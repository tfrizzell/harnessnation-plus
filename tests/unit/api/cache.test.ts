// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import 'fake-indexeddb/auto';

import { IndexedDBCache } from '@src/api/cache';


describe('IndexedDBCache', () => {
    let cache: IndexedDBCache;

    beforeEach(async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => { });
        vi.spyOn(console, 'error').mockImplementation(() => { });

        // The minimum enabled default TTL is 60 seconds.
        cache = new IndexedDBCache(60_000);

        // The database name is shared, so start each test with an empty store.
        await cache.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('constructor', () => {
        it('uses the default TTL when none is provided', () => {
            const instance = new IndexedDBCache();

            expect(instance.ttl).toBe(14_400_000);
        });

        it('uses the configured TTL', () => {
            expect(cache.ttl).toBe(60_000);
        });

        it.each([
            -1,
            Number.NaN,
            Number.POSITIVE_INFINITY,
            Number.NEGATIVE_INFINITY,
        ])('rejects an invalid TTL (%s)', ttl => {
            expect(() => new IndexedDBCache(ttl))
                .toThrow(RangeError);
        });

        it('allows a zero TTL', () => {
            const instance = new IndexedDBCache(0);

            expect(instance.ttl).toBe(0);
        });

        it('warns when the configured TTL is below the minimum', () => {
            const warn = vi.spyOn(console, 'warn')
                .mockImplementation(() => { });

            new IndexedDBCache(30_000);

            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining('ttl=30000'),
                expect.any(String),
                ''
            );
        });
    });

    describe('set', () => {
        it('stores a value that can subsequently be retrieved', async () => {
            await cache.set('horse:123', '<html>Horse</html>');

            await expect(cache.get('horse:123'))
                .resolves.toBe('<html>Horse</html>');
        });

        it('overwrites an existing value', async () => {
            await cache.set('horse:123', 'First value');
            await cache.set('horse:123', 'Second value');

            await expect(cache.get('horse:123'))
                .resolves.toBe('Second value');
        });

        it('stores different values under different keys', async () => {
            await cache.set('horse:123', 'First');
            await cache.set('horse:456', 'Second');

            await expect(cache.get('horse:123')).resolves.toBe('First');
            await expect(cache.get('horse:456')).resolves.toBe('Second');
        });

        it('uses the configured TTL when no override is provided', async () => {
            const now = 1_000_000;
            vi.spyOn(Date, 'now').mockReturnValue(now);

            await cache.set('horse:123', 'Horse');

            // One millisecond before the configured expiration.
            vi.spyOn(Date, 'now').mockReturnValue(now + 59_999);

            await expect(cache.get('horse:123')).resolves.toBe('Horse');

            // At the expiration timestamp, the entry is expired.
            vi.spyOn(Date, 'now').mockReturnValue(now + 60_000);

            await expect(cache.get('horse:123')).resolves.toBeUndefined();
        });

        it('uses a supplied TTL instead of the configured TTL', async () => {
            const now = 1_000_000;
            vi.spyOn(Date, 'now').mockReturnValue(now);

            await cache.set('horse:123', 'Horse', 5);

            vi.spyOn(Date, 'now').mockReturnValue(now + 4);

            await expect(cache.get('horse:123')).resolves.toBe('Horse');

            vi.spyOn(Date, 'now').mockReturnValue(now + 5);

            await expect(cache.get('horse:123')).resolves.toBeUndefined();
        });

        it.each([
            -1,
            Number.NaN,
            Number.POSITIVE_INFINITY,
            Number.NEGATIVE_INFINITY,
        ])('rejects an invalid TTL override (%s)', ttl => {
            expect(() => cache.set('horse:123', 'Horse', ttl))
                .toThrow(RangeError);
        });

        it('rejects an expiration timestamp outside the safe integer range', async () => {
            vi.spyOn(Date, 'now')
                .mockReturnValue(Number.MAX_SAFE_INTEGER);

            await expect(cache.set('horse:123', 'Horse', 1))
                .rejects.toThrow('Expiration timestamp exceeds safe integer range');
        });
    });

    describe('get', () => {
        it('returns undefined for a missing key', async () => {
            await expect(cache.get('horse:123'))
                .resolves.toBeUndefined();
        });

        it('returns the stored value for an existing key', async () => {
            await cache.set('horse:123', 'Horse');

            await expect(cache.get('horse:123'))
                .resolves.toBe('Horse');
        });

        it('removes an expired entry when it is retrieved', async () => {
            const now = 1_000_000;
            vi.spyOn(Date, 'now').mockReturnValue(now);

            await cache.set('horse:123', 'Horse', 5);

            vi.spyOn(Date, 'now').mockReturnValue(now + 5);

            await expect(cache.get('horse:123')).resolves.toBeUndefined();

            // The expired entry should have been deleted, not merely hidden.
            vi.spyOn(Date, 'now').mockReturnValue(now);

            await expect(cache.get('horse:123')).resolves.toBeUndefined();
        });
    });

    describe('delete', () => {
        it('removes an existing entry', async () => {
            await cache.set('horse:123', 'Horse');

            await cache.delete('horse:123');

            await expect(cache.get('horse:123')).resolves.toBeUndefined();
        });

        it('removes multiple entries in one call', async () => {
            await cache.set('horse:123', 'First');
            await cache.set('horse:456', 'Second');
            await cache.set('horse:789', 'Third');

            await cache.delete('horse:123', 'horse:789');

            await expect(cache.get('horse:123')).resolves.toBeUndefined();
            await expect(cache.get('horse:456')).resolves.toBe('Second');
            await expect(cache.get('horse:789')).resolves.toBeUndefined();
        });

        it('does not affect entries that were not requested', async () => {
            await cache.set('horse:123', 'First');
            await cache.set('horse:456', 'Second');

            await cache.delete('horse:123');

            await expect(cache.get('horse:456')).resolves.toBe('Second');
        });

        it('does not fail when deleting a missing key', async () => {
            await expect(cache.delete('horse:123')).resolves.toBeUndefined();
        });
    });

    describe('clear', () => {
        it('removes all entries', async () => {
            await cache.set('horse:123', 'First');
            await cache.set('horse:456', 'Second');

            await cache.clear();

            await expect(cache.get('horse:123')).resolves.toBeUndefined();
            await expect(cache.get('horse:456')).resolves.toBeUndefined();
        });

        it('does not fail when the cache is already empty', async () => {
            await expect(cache.clear()).resolves.toBeUndefined();
        });
    });

    describe('prune', () => {
        it('removes expired entries while preserving unexpired entries', async () => {
            const now = 1_000_000;
            vi.spyOn(Date, 'now').mockReturnValue(now);

            await cache.set('expired:123', 'Expired', 5);
            await cache.set('active:123', 'Active', 10_000);

            vi.spyOn(Date, 'now').mockReturnValue(now + 5);

            await cache.prune();

            await expect(cache.get('expired:123')).resolves.toBeUndefined();
            await expect(cache.get('active:123')).resolves.toBe('Active');
        });

        it('does not remove entries that expire in the future', async () => {
            const now = 1_000_000;
            vi.spyOn(Date, 'now').mockReturnValue(now);

            await cache.set('horse:123', 'Horse', 10_000);

            vi.spyOn(Date, 'now').mockReturnValue(now + 5);

            await cache.prune();

            await expect(cache.get('horse:123')).resolves.toBe('Horse');
        });

        it('does not fail when there are no expired entries', async () => {
            await cache.set('horse:123', 'Horse');

            await expect(cache.prune()).resolves.toBeUndefined();

            await expect(cache.get('horse:123')).resolves.toBe('Horse');
        });

        it('does not fail when the cache is empty', async () => {
            await expect(cache.prune()).resolves.toBeUndefined();
        });
    });

    describe('disabled caching', () => {
        it('does not store values when the configured TTL is zero', async () => {
            const disabledCache = new IndexedDBCache(0);

            await disabledCache.set('horse:123', 'Horse');

            await expect(disabledCache.get('horse:123'))
                .resolves.toBeUndefined();
        });

        it('does not store values when the configured TTL is below the minimum', async () => {
            const disabledCache = new IndexedDBCache(30_000);

            await disabledCache.set('horse:123', 'Horse');

            await expect(disabledCache.get('horse:123'))
                .resolves.toBeUndefined();
        });
    });
});
