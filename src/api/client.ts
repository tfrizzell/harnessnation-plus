import type { DOMNode } from '@src/vendor/domparser/index.js';

import {
    type AgeCondition,
    type Ancestor,
    type Conference,
    type Horse,
    type HorseReference,
    type Progeny,
    type ProgenyReport,
    RaceList,
    StableReference,
    type TrackSize,
} from '../types/domain/index.js';

import { type CacheStore, IndexedDBCache } from './cache.js';
import {
    parseRecord,
    timeToSeconds,
    toCacheKey,
    toCamelCase,
    toCurrency,
    toHorseGender,
    toHorseStableStatus,
    toNumber,
} from './converters.js';
import { parseHTML, querySelector, querySelectorAll } from './parser.js';

/**
 * Represents a record of string values, where individual fields may be undefined.
 */
type DataRecord = Record<string, string | undefined>;

/**
 * Represents references to a horse's sire, dam, breeder, and owner.
 */
type HorseReferences = {
    /** Reference to the horse's sire. */
    sire?: HorseReference;

    /** Reference to the horse's dam. */
    dam?: HorseReference;

    /** Reference to the stable responsible for breeding the horse. */
    breeder?: StableReference;

    /** Reference to the stable that owns the horse. */
    owner?: StableReference;
}

/**
 * Configuration options for a {@link HarnessNationAPI} client instance.
 */
export interface HarnessNationAPIOptions {
    /**
     * Minimum cooling period in milliseconds after receiving a
     * `429 Too Many Requests` response.
     *
     * Must be at least 5,000ms. Defaults to 15,000ms.
     */
    backoffBaseDelay?: number;

    /**
     * Response cache retention period in milliseconds.
     *
     * Values below 60,000ms disable caching. Defaults to 14,400,000ms (4 hours).
     */
    cacheTTL?: number;
}

/**
 * Extends the native {@link RequestInit} interface with additional
 * options for response caching and automatic retry handling.
 */
export interface HarnessNationAPIRequestInit extends RequestInit {
    /**
     * Explicit cache key used to identify the response.
     *
     * When omitted, the request URL's pathname and query string are used.
     */
    cacheKey?: string;

    /**
     * Bypasses the response cache and fetches a fresh response.
     *
     * The fetched response replaces the existing cache entry.
     */
    refresh?: boolean;

    /**
     * Determines whether a response with the specified HTTP status code
     * should trigger an automatic retry.
     *
     * When omitted, the client uses its default retryable status codes.
     */
    retryOn?: (status: number) => boolean;
}

/**
 * Client interface for managing, routing, and caching HTTP requests to HarnessNation.
 */
export class HarnessNationAPI {
    readonly #backoffBaseDelay: number = 15_000;
    readonly #cache: CacheStore;
    #lastRequestAt?: Date;
    #requestCount: number = 0;

    #backoff?: Promise<void>;
    #retryCount: number = 0;

    /**
     * Initializes a new HarnessNation API client instance.
     * 
     * @param options - Configuration overrides for cache life and backoff behaviors.
     */
    constructor(options: HarnessNationAPIOptions = {}) {
        if (options.backoffBaseDelay != null && options.backoffBaseDelay < 5_000)
            console.warn(`%capi/client.ts%c     backoffTimeout=${options.backoffBaseDelay} is below minimum value of 5_000`, 'color:#406e8e;font-weight:bold;', '');

        this.#backoffBaseDelay = options.backoffBaseDelay ?? this.#backoffBaseDelay;
        this.#cache = new IndexedDBCache(options.cacheTTL);
    }

    /** @returns Timestamp of the last outbound request dispatch, if any. */
    get lastRequestAt(): Date | undefined {
        return this.#lastRequestAt;
    }

    /** @returns Total accumulation of requests executed during this instantiation lifecycle. */
    get requestCount(): number {
        return this.#requestCount;
    }

    /**
     * Fetches a resource using the native Fetch API, with automatic retry handling,
     * response caching, and HTML normalization.
     *
     * Cached responses are returned when available unless the cache entry has expired.
     *
     * @param input - The URL or request to fetch.
     * @param init - Optional fetch configuration, including request headers and options.
     * @returns A promise that resolves to the normalized response HTML.
     * @throws If the request fails or the server returns a non-retriable response.
     */
    async fetch(
        input: string | URL | globalThis.Request,
        init?: HarnessNationAPIRequestInit
    ): Promise<string> {
        const key = init?.cacheKey ?? toCacheKey(input);

        if (init?.refresh !== true) {
            const cached = await this.#cache.get(key);

            if (cached != null)
                return cached;
        }

        const value = await this.#fetch(input, init);
        await this.#cache.set(key, value);
        return value;
    }

    /**
     * Fetches a horse's information.
     *
     * @param id - The horse's unique identifier.
     * @param refresh - Whether to force a cache refresh. Defaults to `false`.
     * @returns A promise that resolves with the horse's information.
     * @throws If the horse's information cannot be parsed.
     */
    async getHorse(id: number, refresh: boolean = false): Promise<Horse> {
        const doc = parseHTML(await this.fetch(
            `https://www.harnessnation.com/horse/${id}`,
            { refresh }
        ));

        const horseId = doc.querySelector('.hn-horse-id-copy')?.textContent.trim().replace(/^#/, '');
        const horseName = doc.querySelector('#horse-name')?.textContent.trim();

        const ownerEl = doc.querySelector('a.hn-horse-owner, a.hn-horse-owner-name');
        const ownerId = ownerEl?.getAttribute('href')?.split('/').pop();

        const breederEl = querySelector(doc, '.hn-horse-lineage .hn-horse-link[href*="/stable/"]');
        const breederId = breederEl?.getAttribute('href')?.split('/').pop();

        const facts = querySelectorAll(doc, '.hn-horse-facts .hn-horse-fact')
            .reduce<DataRecord>((facts, el) => {
                const label = el.querySelector('dt')?.textContent;
                const valueEl = el.querySelector('[data-geld-profile-gender]') ?? el.querySelector('dd');
                let child: DOMNode | null | undefined;

                while ((child = valueEl?.querySelector('.hn-horse-fact-subvalue')) != null)
                    valueEl?.removeChild(child);

                return !label ? facts : {
                    ...facts,
                    [toCamelCase(label)]: valueEl?.textContent.trim(),
                };
            }, {});

        if (
            !horseId
            || !horseName
            || !ownerEl
            || !ownerId
            || !breederEl
            || !breederId
            || !facts.age
            || !facts.gender
            || !facts.location
        )
            throw new Error(`Unable to parse info horse ${id}`);

        if (Number(horseId) !== id)
            throw new Error(`Unexpected horse ID: ${horseId}`);

        const ancestors = querySelectorAll(doc, '.hn-horse-lineage .hn-horse-link[href*="/horse/"]')
            .map<HorseReference | null>(el => {
                const id = el.getAttribute('href')?.split('/').pop();

                return id == null ? null : {
                    id: Number(id),
                    name: el.textContent.trim()
                };
            });

        const performance = querySelectorAll(doc, '.hn-horse-performance .hn-horse-record-card')
            .reduce<DataRecord>((facts, el) => {
                const prefix = el.closest('.hn-horse-record-group')?.querySelector('h3')?.textContent.trim();
                const label = el.querySelector('dt')?.textContent.trim();

                return !label ? facts : {
                    ...facts,
                    [toCamelCase(`${prefix} ${label}`)]: el.querySelector('dd')?.textContent.trim(),
                };
            }, {});

        const [starts, firsts, seconds, thirds] = parseRecord(performance.lifetimeRecord)

        const [
            stakesStarts,
            stakesFirsts,
            stakesSeconds,
            stakesThirds
        ] = parseRecord(performance.lifetimeStakesFinalsRecord);

        return {
            id: Number(horseId),
            name: horseName,
            sire: ancestors[0] ?? null,
            dam: ancestors[1] ?? null,
            breeder: {
                id: Number(breederId),
                name: breederEl.textContent.trim(),
            },
            owner: {
                id: Number(ownerId),
                name: ownerEl.textContent.trim(),
            },
            age: Number(facts.age),
            gender: toHorseGender(facts.gender),
            stable: toHorseStableStatus(facts.location),
            starts,
            firsts,
            seconds,
            thirds,
            earnings: toCurrency(performance.lifetimeEarnings) ?? 0,
            stakesEarnings: toCurrency(performance.lifetimeStakesEarnings) ?? 0,
            stakesFinalStarts: stakesStarts,
            stakesFinalFirsts: stakesFirsts,
            stakesFinalSeconds: stakesSeconds,
            stakesFinalThirds: stakesThirds,
            stakesFinalEarnings: toCurrency(performance.lifetimeStakesFinalsEarnings) ?? 0,
            mark: !facts.lifetimeMark?.trim() ? null : timeToSeconds(facts.lifetimeMark),
            hallOfFame: doc.querySelector('.hn-hof-trophy') != null,
            overallAwardWinner: doc.querySelector('.hn-profile-trophy[aria-label="Overall annual awards"]') != null,
            conferenceAwardWinner: doc.querySelector('.hn-profile-trophy[aria-label="Conference annual awards"]') != null,
            stakesWinner: stakesFirsts > 0,
            stakesRunnerUp: stakesSeconds > 0,
            stakesThirdPlace: stakesThirds > 0,
        };
    }

    /**
     * Fetches a horse's pedigree.
     *
     * @param id - The horse's unique identifier.
     * @param refresh - Whether to force a cache refresh. Defaults to `false`.
     * @returns A promise that resolves with the horse's pedigree, including unpopulated positions.
     * @throws If authentication fails or the CSRF token cannot be obtained.
     */
    async getPedigree(id: number, refresh: boolean = false): Promise<Array<Ancestor>> {
        const doc = parseHTML(await this.fetch(
            `https://www.harnessnation.com/horse/${id}/details/pedigree`,
            { refresh }
        ));

        return querySelectorAll(doc, '.hn-pedigree-card')
            .filter(el => el.getAttribute('data-generation') != '0')
            .map((el, index) => {
                const type = el.getAttribute('data-line');
                const generation = el.getAttribute('data-generation');
                const unknown = el.getAttribute('data-unknown');

                if (!type || !generation)
                    throw new Error(`Unable to parse horse ${id}`);

                if (type !== 'sire' && type !== 'dam')
                    throw new Error(`Unexpected ancestor type: ${type}`);

                if (unknown != null) {
                    return {
                        type,
                        generation: Number(generation.trim()),
                        position: index,
                    };
                }

                const nameEl = el.querySelector('.hn-pedigree-name');
                const horseId = nameEl?.getAttribute('href')?.split('/').pop();
                const horseName = nameEl?.textContent;
                const mark = el.querySelector('.hn-pedigree-meta')?.textContent.replace(/.*?Mark:\s*(\d+:\d+\.\d+).*/i, '$1');
                const achievements = el.querySelector('.hn-pedigree-achievements');

                if (!horseId || !horseName)
                    throw new Error(`Unable to parse pedigree for horse ${id}`);

                return {
                    id: Number(horseId.trim()),
                    name: horseName.trim(),
                    mark: !mark ? null : timeToSeconds(mark),
                    hallOfFame: achievements?.querySelector('[aria-label="Hall of Fame"]') != null,
                    overallAwardWinner: achievements?.querySelector('[aria-label="Overall annual awards"]') != null,
                    conferenceAwardWinner: achievements?.querySelector('[aria-label="Conference annual awards"]') != null,
                    stakesWinner: achievements?.querySelector('[aria-label="Stakes final wins"]') != null,
                    stakesRunnerUp: achievements?.querySelector('[aria-label="Stakes final seconds"]') != null,
                    stakesThirdPlace: achievements?.querySelector('[aria-label="Stakes final thirds"]') != null,
                    type,
                    generation: Number(generation.trim()),
                    position: index,
                };
            });
    }

    /**
     * Fetches a horse's progeny list.
     *
     * @param id - The horse's unique identifier.
     * @param refresh - Whether to force a cache refresh. Defaults to `false`.
     * @returns A promise that resolves with the horse's progeny.
     */
    async getProgenyList(id: number, refresh: boolean = false): Promise<Array<Progeny>> {
        const baseUrl = `https://www.harnessnation.com/horse/${id}/details/progeny?sort=horse_name&direction=asc&per_page=100`;
        const progeny: Array<Progeny> = [];
        const progenyIds: Array<number> = [];
        let pages = 1

        for (let page = 1; page <= pages; page++) {
            const html = await this.fetch(
                `${baseUrl}&page=${page}`,
                { refresh }
            );

            if (page === 1)
                pages = Math.ceil(Number(html.match(/\d+ of (\d+) foals/)?.[1] ?? 1) / 100);

            const doc = parseHTML(html);

            for (const row of querySelectorAll(doc, 'table tbody tr')) {
                const linkEl = querySelector(row, 'th a.hn-horse-link');
                const horseId = toNumber(linkEl?.getAttribute('href')?.split('/').pop());
                const horseName = linkEl?.textContent.trim();

                if (!horseId || !horseName)
                    throw new Error(`Unable to parse progeny list for horse ${id}`);

                if (progenyIds.includes(horseId))
                    continue;

                const refs = querySelectorAll(row, 'dt')
                    .reduce<HorseReferences>((data, el) => {
                        const label = el.textContent.trim().toLowerCase();
                        const valueEl = querySelector(el.parentNode, 'dd a');
                        const valueId = valueEl?.getAttribute('href')?.split('/').pop();

                        return !label || !valueEl || !valueId ? data : {
                            ...data,
                            [label]: {
                                id: Number(valueId),
                                name: valueEl.textContent.trim(),
                            }
                        };
                    }, {});

                const mark = row.children[2].textContent.trim();

                const [
                    ageString,
                    gender,
                    stable,
                ] = row.children[3].textContent
                    .match(/(\d+)yo (\S+) · (\S+ Stable)/)
                    ?.slice(1, 4) ?? [];

                const age = toNumber(ageString);
                const [starts, firsts, seconds, thirds] = parseRecord(row.children[4].textContent);

                const [
                    earnings,
                    stakesEarnings,
                    stakesFinalEarnings,
                ] = row.children.slice(5, 8)
                    .map(el => el.textContent.trim());;

                if (
                    !refs.sire
                    || !refs.dam
                    || !refs.breeder
                    || !age
                    || !gender
                    || !stable
                )
                    throw new Error(`Unable to parse progeny list for horse ${id}`);

                progeny.push(
                    {
                        id: horseId,
                        name: horseName,
                        sire: refs.sire,
                        dam: refs.dam,
                        breeder: refs.breeder,
                        owner: refs.owner ?? null,
                        age,
                        gender: toHorseGender(gender),
                        stable: toHorseStableStatus(stable),
                        starts,
                        firsts,
                        seconds,
                        thirds,
                        earnings: toCurrency(earnings) ?? 0,
                        stakesEarnings: toCurrency(stakesEarnings) ?? 0,
                        stakesFinalEarnings: toCurrency(stakesFinalEarnings) ?? 0,
                        mark: !mark || mark === '-' ? null : timeToSeconds(mark),
                        hallOfFame: row.querySelector('[aria-label="Hall of Fame"]') != null,
                        overallAwardWinner: row.querySelector('[aria-label="Overall annual awards"]') != null,
                        conferenceAwardWinner: row.querySelector('[aria-label="Conference annual awards"]') != null,
                        stakesWinner: row.querySelector('[aria-label="Stakes final wins"]') != null,
                        stakesRunnerUp: row.querySelector('[aria-label="Stakes final seconds"]') != null,
                        stakesThirdPlace: row.querySelector('[aria-label="Stakes final thirds"]') != null,
                    }
                );

                progenyIds.push(horseId);
            }
        }

        return progeny
    }

    /**
     * Fetches a horse's progeny report.
     *
     * @param id - The ID of the horse.
     * @param refresh - Whether to force a cache refresh. Defaults to `false`.
     * @returns A promise that resolves to the horse's progeny report.
     */
    async getProgenyReport(id: number, refresh: boolean = false): Promise<ProgenyReport> {
        const doc = parseHTML(await this.fetch(
            `https://www.harnessnation.com/horse/${id}/details/progeny-report`,
            { refresh }
        ));

        const data = querySelectorAll(doc, '.hn-horse-record-card')
            .reduce<DataRecord>((facts, el) => {
                const label = el.querySelector('dt')?.textContent
                    .replace(/[^A-Za-z0-9\s]/g, ' ')
                    .trim()
                    .toLowerCase()
                    .replace(/(\S)\s+(\S)/ig, (_, a: string, b: string) => `${a.toLowerCase()}${b.toUpperCase()}`);

                const value = el.querySelector('dd')?.innerHTML
                    .replace(/<(\S+)[^>]*>(.*?)<\/\1>/g, '')
                    .trim()

                return !label ? facts : { ...facts, [label]: value };
            }, {});

        const distribution = data.femaleMale?.split('/').map(toNumber);
        const [starts, firsts, seconds, thirds] = parseRecord(data.lifetimeRecord);

        const [
            stakeStarts,
            stakeFirsts,
            stakeSeconds,
            stakeThirds
        ] = parseRecord(data.finalsRecord);

        return {
            totalFoals: toNumber(data.totalFoals) ?? 0,
            totalFemale: distribution?.[0] ?? 0,
            totalMale: distribution?.[1] ?? 0,
            totalStarters: toNumber(data.starters) ?? 0,
            totalWinners: toNumber(data.winners) ?? 0,
            totalPlacers: toNumber(data.placers) ?? 0,
            totalEarnings: toCurrency(data.totalEarnings) ?? 0,
            lifetimeStarts: starts,
            lifetimeFirsts: firsts,
            lifetimeSeconds: seconds,
            lifetimeThirds: thirds,
            stakesEarnings: toCurrency(data.stakesEarnings) ?? 0,
            stakesFinalsStarters: toNumber(data.finalStarters) ?? 0,
            stakesFinalsWinners: toNumber(data.finalWinners) ?? 0,
            stakesFinalsPlacers: toNumber(data.finalPlacers) ?? 0,
            stakesFinalsStarts: stakeStarts,
            stakesFinalsFirsts: stakeFirsts,
            stakesFinalsSeconds: stakeSeconds,
            stakesFinalsThirds: stakeThirds,
            stakesFinalsEarnings: toCurrency(data.stakesFinalEarnings) ?? 0,
        };
    }

    /**
     * Fetches a horse's race history.
     * 
     * @param id - The id of the horse.
     * @param refresh - A flag to control whether to force a cache refresh. Defaults to `false`.
     * @returns A promise that resolves with the HTML content of the race history page.
     */
    async getRaceHistory(id: number, refresh: boolean = false): Promise<RaceList> {
        const doc = parseHTML(await this.fetch(
            `https://www.harnessnation.com/horse/${id}/details/races`,
            { refresh }
        ));

        return RaceList.from(
            querySelectorAll(doc, '.hn-horse-race-result'),
            el => {
                const titleEl = el.querySelector('.hn-horse-race-title')?.querySelector('.hn-horse-link');
                const metaEls = el.querySelector('.hn-horse-race-meta')?.querySelectorAll('span');
                const dateEl = el.querySelector('.hn-horse-race-date')?.querySelector('span');
                const clockEl = el.querySelector('.hn-horse-race-clock');

                if (!titleEl || !metaEls || !dateEl || !clockEl)
                    throw new Error(`Unable to parse race history for horse ${id}`);

                const raceId = toNumber(titleEl.getAttribute('href')?.split('/').pop());

                const conference = dateEl.querySelector('img')
                    ?.getAttribute('src')
                    ?.replace(/.*?\/conference_(.{2}).*?\.png.*/, '$1')
                    .toUpperCase();

                const [age, condition] = metaEls[0].textContent.split(' ', 2);
                const elim = metaEls.length === 6 ? metaEls.splice(4, 1) : undefined;
                const purse = toCurrency(metaEls[4].textContent);
                const finish = toNumber(clockEl.querySelector('.hn-horse-race-place')?.textContent);
                const time = clockEl.querySelector('.hn-horse-race-time')?.textContent.trim();
                const earnings = toCurrency(clockEl.querySelector('.hn-horse-race-earnings')?.textContent.replace('Purse earnings:', ''));

                if (!raceId || !conference || !purse || !finish || !time)
                    throw new Error(`Unable to parse race history for horse ${id}`);

                return {
                    id: raceId,
                    date: new Date(dateEl.textContent.trim().replace(/^\S*\s+(\S+)\s+(\d+)\S*,\s+(\d+)$/, '$1 $2, $3')),
                    conference: conference as Conference,
                    name: elim != null ? titleEl.textContent.trim().replace(/ Elim$/, '') : titleEl.textContent.trim(),
                    stake: el.querySelector('[title="Premium only"]') != null,
                    elim: elim != null,
                    age: age.toLowerCase() as AgeCondition,
                    condition: condition.trim(),
                    gait: metaEls[1].textContent.trim().toLowerCase() === 'trotting' ? 'trot' : 'pace',
                    trackSize: metaEls[2].textContent.trim().toLowerCase().replace(/ mile$/, '') as TrackSize,
                    trackCondition: metaEls[3].textContent.trim().toLowerCase(),
                    purse,
                    finish,
                    time: timeToSeconds(time),
                    earnings: earnings ?? 0,
                };
            }
        );
    }

    /**
     * Removes expired entries from the API response cache.
     *
     * @returns A promise that resolves when cache pruning is complete.
     */
    async pruneCache(): Promise<void> {
        await this.#cache.prune()
    }

    /**
     * A wrapper around the native fetch API that intercepts retriable response codes to trigger
     * automatic exponential backoff retries.
     * 
     * Response text is mutated to normalize some HTML entities such as `&nbsp;` and `&#039;`.

     * @param input - The URL or request to fetch.
     * @param init - The fetch request options.
     * @returns A promise that resolves with the normalized HTML string.
     */
    async #fetch(
        input: string | URL | globalThis.Request,
        init?: HarnessNationAPIRequestInit
    ): Promise<string> {
        await this.#backoff;

        const {
            cacheKey: _cacheKey,
            refresh: _refresh,
            retryOn: _retryOn,
            ...fetchInit
        } = init ?? {};

        this.#lastRequestAt = new Date();
        this.#requestCount++;

        const res = await fetch(
            input instanceof globalThis.Request ? input.clone() : input,
            {
                referrer: 'https://www.harnessnation.com/',
                ...fetchInit
            }
        );

        if (!res.ok) {
            if (!this.#shouldRetry(res.status, init))
                throw new Error(`${res.status} ${res.statusText}`.trim());

            await this.#startBackoff(res);
            return this.#fetch(input, init);
        }

        const html = await res.text();

        if (this.#backoff == null)
            this.#retryCount = 0;

        return html
            .replace(/&nbsp;|&#160;|\u00a0/g, ' ')
            .replace(/&#039;|&apos;/g, "'")
            .replace(/&ndash;|&#8211;|\u2013|—/g, '-')
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&');
    }

    /**
     * Determines whether an HTTP response status should trigger a request retry.
     *
     * Uses the custom `retryOn` predicate when provided; otherwise, retries
     * responses with status codes 408, 425, 429, 500, 502, 503, or 504.
     *
     * @param status - The HTTP response status code.
     * @param init - Optional request configuration containing a custom retry predicate.
     * @returns Whether the request should be retried.
     */
    #shouldRetry(status: number, init?: HarnessNationAPIRequestInit): boolean {
        if (init?.retryOn) return init.retryOn(status);
        return [408, 425, 429, 500, 502, 503, 504].includes(status);
    }

    /**
     * Initiates an exponential backoff cooling period after a retriable response status code.
     * 
     * Multiplies the baseline time by 2^retryCount.
     * 
     * @param res - The request response.
     * @throws {Error} If the maximum retry threshold is exceeded.
     */
    #startBackoff(res: Response): Promise<void> {
        if (this.#backoff != null)
            return this.#backoff;

        if (this.#retryCount >= 5) {
            this.#retryCount = 0;
            throw new Error('Unable to communicate with HarnessNation. Please wait a few minutes and try again.');
        }

        return this.#backoff = new Promise(resolve => {
            this.#retryCount++;

            const retryAfter = res.headers.get('Retry-After');
            let timeout: number = NaN;

            if (retryAfter) {
                if (/^\d+(\.\d+)?$/.test(retryAfter))
                    timeout = parseFloat(retryAfter) * 1000;
                else
                    timeout = Date.parse(retryAfter) - Date.now().valueOf();

                if (!Number.isNaN(timeout))
                    console.debug(`%charnessnation.ts%c     'Retry-After' header detected; retrying in ${(timeout / 1000).toFixed(0)} seconds...`, 'color:#406e8e;font-weight:bold;', '');
            }

            if (!Number.isFinite(timeout) || timeout < 1) {
                timeout = this.#backoffBaseDelay * Math.pow(2, this.#retryCount - 1);
                console.debug(`%charnessnation.ts%c     Backing off; retry #${this.#retryCount} in ${(timeout / 1000).toFixed(0)} seconds...`, 'color:#406e8e;font-weight:bold;', '');
            }

            setTimeout(() => {
                this.#backoff = undefined;
                resolve();
            }, timeout);
        });
    }
}