import {
    type HorseGender,
    type HorseStableStatus,
} from '../types/domain/index.js';

/**
 * Converts a colon-separated time string into seconds, rounded to two decimal places.
 *
 * @param time The time string to convert (e.g. `"1:23.45"`).
 * @returns The equivalent time in seconds.
 */
export function timeToSeconds(time: string): number {
    return Math.round(
        100 * time.trim()
            .split(':')
            .map(parseFloat)
            .reduce((seconds, time, index) =>
                seconds + (index === 0 ? time * 60 : time), 0)
    ) / 100;
}

/**
 * Converts a request URL into a cache key using its pathname and query string.
 *
 * When given a {@link Request} object, its URL is used. The URL's origin
 * and fragment are excluded from the resulting key.
 *
 * @param url - URL, URL string, or Request object to derive the cache key from.
 * @returns A cache key consisting of the URL pathname and query string.
 */
export function toCacheKey(url: string | URL | globalThis.Request): string {
    if (url instanceof globalThis.Request)
        url = url.url;

    if (typeof url === 'string')
        url = new URL(url);

    return `${url.pathname}${url.search}`;
}

/**
 * Converts a Harness Nation horse gender value into a normalized
 * {@link HorseGender}.
 *
 * @param value - The raw gender value (e.g. "Colt", "Stallion", "Filly", "Mare", or "Gelding").
 * @returns The normalized horse gender.
 * @throws {Error} If the gender value is unsupported.
 */
export function toHorseGender(value: string): HorseGender {
    switch (value.trim().toLowerCase()) {
        case 'colt':
        case 'stallion':
            return 'male';

        case 'filly':
        case 'mare':
            return 'female';

        case 'gelding':
            return 'gelding';

        default:
            throw new Error(`Unsupported gender: ${value}`);
    }
}

/**
 * Converts a Harness Nation stable value into a normalized
 * {@link HorseStableStatus}.
 *
 * Accepts stable names with or without the "stable" suffix.
 *
 * @param value - The raw stable value (e.g. "Main", "Main Stable", or "Breeding").
 * @returns The normalized stable status.
 * @throws {Error} If the stable value is unsupported.
 */
export function toHorseStableStatus(value: string): HorseStableStatus {
    switch (value.trim().toLowerCase().replace(/ stable$/, '')) {
        case 'main':
            return 'main';

        case 'breeding':
            return 'breeding';

        case 'retired':
            return 'retired';

        default:
            throw new Error(`Unsupported stable: ${value}`);
    }
}