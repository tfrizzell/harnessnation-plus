import { isMobileOS } from '../lib/utils.js';

/**
 * A cached API response and its expiration timestamp.
 */
export interface CacheEntry {
    /** The unique cache key. */
    key: string;

    /** The serialized response value. */
    value: string;

    /** The Unix timestamp, in milliseconds, when the entry expires. */
    expiresAt: number;
}

/**
 * Provides asynchronous operations for managing cached API responses.
 *
 * Implementations may disable caching in unsupported environments.
 */
export interface CacheStore {
    /** Removes all entries from the cache. */
    clear(): Promise<void>;

    /**
     * Removes one or more entries from the cache.
     * @param key The first key to remove.
     * @param keys Additional keys to remove.
     */
    delete(key: string, ...keys: Array<string>): Promise<void>;

    /**
     * Retrieves a cached response.
     *
     * Expired entries are treated as cache misses and removed.
     * @param key The key of the entry to retrieve.
     * @returns The cached value, or `undefined` if the entry is missing or expired.
     */
    get(key: string): Promise<string | undefined>;

    /** Removes all expired entries from the cache. */
    prune(): Promise<void>;

    /**
     * Stores a response in the cache.
     * @param key The unique key under which to store the response.
     * @param value The serialized response value.
     * @param ttl The entry's time to live, in milliseconds. Defaults to the cache's configured TTL.
     */
    set(key: string, value: string, ttl?: number): Promise<void>;
}

/**
 * An IndexedDB-backed store for caching API responses.
 *
 * Cache initialization is asynchronous. Operations wait for initialization
 * to complete before accessing the database.
 *
 * Caching is disabled when IndexedDB is unavailable, the environment is
 * a mobile OS, or the configured default TTL is below 60 seconds.
 */
export class IndexedDBCache implements CacheStore {
    #db?: IDBDatabase;
    readonly #ttl: number;
    readonly #startup: Promise<void>;

    /**
     * Creates an IndexedDB response cache.
     *
     * @param ttl The default time to live for entries, in milliseconds.
     * Defaults to four hours. Values below 60 seconds disable caching.
     * @throws {RangeError} If the TTL is negative or not finite.
     */
    constructor(ttl: number = 14_400_000) {
        this.#validateTTL(ttl);

        if (ttl > 0 && ttl < 60_000)
            this.#warn(`ttl=${ttl} is below minimum value of 60_000`);

        this.#ttl = ttl;
        this.#startup = this.#initialize();
    }

    /** @returns The default cache time-to-live value in milliseconds. */
    get ttl(): number {
        return this.#ttl;
    }

    /**
     * Opens the database and prepares its object store.
     *
     * Resolves without a database when caching is unavailable or initialization
     * fails. Errors are logged.
     */
    #initialize(): Promise<void> {
        if (typeof indexedDB === 'undefined')
            return Promise.resolve();

        return isMobileOS().then(isMobile => {
            if (isMobile) {
                this.#error('Mobile OS Detected: disabling response cache');
                return;
            }

            if (this.#ttl < 60_000) {
                this.#debug(`Setting ttl=${this.#ttl}: disabling api cache`);
                return;
            }

            return new Promise<void>(resolve => {
                let settled = false;

                const finish = () => {
                    if (settled)
                        return false;

                    settled = true;
                    clearTimeout(timeout);
                    return true;
                };

                const timeout = setTimeout(() => {
                    if (!finish())
                        return;

                    this.#error('Failed to open api cache: timed out');
                    resolve();
                }, 5000);

                const req = indexedDB.open('cache:api', 3);

                req.addEventListener('error', () => {
                    if (!finish())
                        return;

                    const error = req.error;
                    this.#error(`Failed to open api cache: ${error?.message}`, error);
                    resolve();
                });

                req.addEventListener('blocked', () => {
                    this.#warn('Opening api cache blocked by another connection');
                });

                req.addEventListener('upgradeneeded', () => {
                    this.#debug('Updating api cache');
                    const db = req.result;

                    if (db.objectStoreNames.contains('responses'))
                        db.deleteObjectStore('responses');

                    db.createObjectStore('responses', { keyPath: 'key' })
                        .createIndex('expiresAt', 'expiresAt', { unique: false });
                });

                req.addEventListener('success', () => {
                    if (!finish()) {
                        req.result.close();
                        return;
                    }

                    const db = req.result;
                    this.#db = db;

                    db.addEventListener('close', () => {
                        if (this.#db === db)
                            this.#db = undefined;
                    });

                    db.addEventListener('versionchange', () => {
                        if (this.#db === db)
                            this.#db = undefined;

                        db.close();                        
                    });

                    resolve();
                });
            });
        }).catch((error: unknown) => {
            this.#error(
                'Failed to initialize api cache',
                error instanceof Error ? error : undefined
            );
        });
    }

    /**
     * Waits for initialization and executes an operation when caching is enabled.
     *
     * @param operation The database operation to execute.
     * @param fallback The value to return when caching is unavailable. Defaults to `undefined`.
     * @returns The operation's result, or the fallback value.
     */
    async #execute<T>(
        operation: (db: IDBDatabase) => Promise<T>,
        fallback?: T
    ): Promise<T> {
        await this.#startup;

        if (!this.#db)
            return fallback as T;

        return operation(this.#db);
    }

    /**
     * Executes a read-write transaction and settles when it completes or aborts.
     *
     * Rejects if the transaction aborts or the execution callback throws.
     *
     * @param db The database connection.
     * @param operation The operation name, used for error reporting.
     * @param execute The function that performs the transaction's requests.
     */
    #transaction(
        db: IDBDatabase,
        operation: string,
        execute: (tx: IDBTransaction) => void
    ): Promise<void> {
        const tx = db.transaction(['responses'], 'readwrite');

        return new Promise((resolve, reject) => {
            tx.addEventListener('abort', () => {
                reject(this.#transactionError(operation, tx));
            });

            tx.addEventListener('complete', () => {
                resolve();
            });

            try {
                execute(tx);
            } catch (error) {
                try {
                    tx.abort();
                } catch {
                    // Transaction is already inactive.
                }

                reject(this.#errorFrom(error));
            }
        });
    }

    /**
     * Removes all entries from the cache.
     *
     * Resolves without performing an operation when caching is unavailable.
     */
    clear(): Promise<void> {
        return this.#execute(db =>
            this.#transaction(db, 'clear', tx => {
                tx.objectStore('responses').clear();
            })
        );
    }

    /**
     * Removes one or more entries from the cache.
     *
     * All keys are deleted within a single transaction.
     * Resolves without performing an operation when caching is unavailable.
     *
     * @param key The first key to remove.
     * @param keys Additional keys to remove.
     */
    delete(key: string, ...keys: Array<string>): Promise<void> {
        return this.#execute(db =>
            this.#transaction(db, 'delete', tx => {
                const store = tx.objectStore('responses');

                for (const cacheKey of [key, ...keys])
                    store.delete(cacheKey);
            })
        );
    }

    /**
     * Retrieves a cached response.
     *
     * Expired entries are treated as cache misses and removed.
     * Resolves with `undefined` when caching is unavailable.
     *
     * @param key The key of the entry to retrieve.
     * @returns The cached value, or `undefined` if the entry is missing, expired, or unavailable.
     */
    get(key: string): Promise<string | undefined> {
        return this.#execute(db => {
            const tx = db.transaction(['responses'], 'readwrite');

            return new Promise<string | undefined>((resolve, reject) => {
                let value: string | undefined;

                tx.addEventListener('abort', () => {
                    reject(this.#transactionError('get', tx));
                });

                tx.addEventListener('complete', () => {
                    resolve(value);
                });

                const store = tx.objectStore('responses');
                const req = store.get(key);

                req.addEventListener('success', () => {
                    const entry = req.result as CacheEntry | undefined;

                    if (!entry || entry.expiresAt <= Date.now()) {
                        if (entry)
                            store.delete(key);

                        return;
                    }

                    value = entry.value;
                });
            });
        });
    }

    /**
     * Removes all expired entries from the cache.
     *
     * Resolves without performing an operation when caching is unavailable.
     */
    prune(): Promise<void> {
        return this.#execute(db =>
            this.#transaction(db, 'prune', tx => {
                const store = tx.objectStore('responses');
                const req = store.index('expiresAt').openCursor(IDBKeyRange.upperBound(Date.now()));

                req.addEventListener('success', () => {
                    const cursor = req.result;

                    if (!cursor)
                        return;

                    store.delete(cursor.primaryKey);
                    cursor.continue();
                });
            })
        );
    }

    /**
     * Stores a response in the cache.
     *
     * The entry's expiration timestamp is calculated from the current time
     * and the specified TTL, or the cache's default TTL when omitted.
     *
     * Resolves without performing an operation when caching is unavailable.
     *
     * @param key The unique key under which to store the response.
     * @param value The serialized response value.
     * @param ttl The entry's time to live, in milliseconds. Defaults to the cache's configured TTL.
     * @throws {RangeError} If the TTL is negative, not finite, or produces an unsafe expiration
     *                      timestamp.
     */
    set(key: string, value: string, ttl?: number): Promise<void> {
        this.#validateTTL(ttl);

        return this.#execute(db =>
            this.#transaction(db, 'set', tx => {
                const expiresAt = Date.now() + (ttl ?? this.#ttl);

                if (!Number.isSafeInteger(expiresAt))
                    throw new RangeError('Expiration timestamp exceeds safe integer range');

                const entry: CacheEntry = {
                    key,
                    value,
                    expiresAt,
                };

                tx.objectStore('responses').put(entry);
            })
        );
    }

    /**
     * Logs a debug message to the console.
     *
     * @param message The message to log.
     */
    #debug(message: string): void {
        console.debug(
            `%capi/cache.ts%c     ${message}`,
            'color:#406e8e;font-weight:bold;',
            ''
        );
    }

    /**
     * Logs an error message and optional error details to the console.
     *
     * @param message The error message to log.
     * @param error The associated error, if available.
     */
    #error(message: string, error?: Error | null): void {
        console.error(
            `%capi/cache.ts%c     ${message}`,
            'color:#406e8e;font-weight:bold;',
            ''
        );

        if (error)
            console.error(error);
    }

    /**
     * Converts an unknown value into an Error instance.
     *
     * @param error The value to convert.
     * @returns The original error, or a new Error containing its string representation.
     */
    #errorFrom(error: unknown): Error {
        return error instanceof Error
            ? error
            : new Error(String(error));
    }

    /**
     * Creates and logs an error associated with a failed transaction.
     *
     * @param operation The operation that failed.
     * @param tx The failed transaction.
     * @returns The resulting transaction error.
     */
    #transactionError(operation: string, tx: IDBTransaction): Error {
        const error = tx.error;
        const message = `Failed to ${operation} api response cache: ${error?.message ?? 'transaction aborted'}`;
        this.#error(message, error);
        return this.#errorFrom(error ?? message);
    }

    /**
     * Validates a time-to-live value.
     *
     * @param ttl The time to live, in milliseconds.
     * @throws {RangeError} If the TTL is negative or not finite.
     */
    #validateTTL(ttl: number | undefined): void {
        if (ttl == null)
            return;

        if (!Number.isFinite(ttl) || ttl < 0)
            throw new RangeError(`Invalid ttl=${ttl}: expected a finite number`);
    }

    /**
     * Logs a warning message to the console.
     *
     * @param message The warning message to log.
     */
    #warn(message: string): void {
        console.warn(
            `%capi/cache.ts%c     ${message}`,
            'color:#406e8e;font-weight:bold;',
            ''
        );
    }
}