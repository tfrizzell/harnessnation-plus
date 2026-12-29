import {
    type HorseGender,
    type HorseStableStatus,
} from '../types/domain/index.js';

/**
 * Parses a racing record into its individual result counts.
 *
 * The record is expected to contain four hyphen-separated values
 * representing starts, first-place finishes, second-place finishes,
 * and third-place finishes, respectively. Commas are accepted as
 * thousands separators.
 *
 * Missing or invalid records default all values to zero.
 *
 * @param record The racing record string (e.g. `"1,234-123-45-6"`), or `undefined`.
 * @returns A tuple containing starts, firsts, seconds, and thirds.
 *
 * @example
 * parseRecord('1,234-123-45-6'); // [1234, 123, 45, 6]
 * parseRecord(undefined); // [0, 0, 0, 0]
 * parseRecord('invalid'); // [0, 0, 0, 0]
 */
export function parseRecord(record: string | undefined): [number, number, number, number] {
    const [starts, firsts, seconds, thirds] = record?.trim()
        .match(/([\d,]+)-([\d,]+)-([\d,]+)-([\d,]+)/)
        ?.slice(1)
        .map(toNumber) ?? [];

    return [starts ?? 0, firsts ?? 0, seconds ?? 0, thirds ?? 0];
}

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
 * Converts a string into camelCase by normalizing whitespace, separators,
 * and accented characters.
 *
 * The input is trimmed, decomposed using Unicode normalization (NFD),
 * and stripped of combining diacritical marks. It is then converted to
 * lowercase, split on sequences of non-alphanumeric characters, and
 * joined without separators, with the first character of each subsequent
 * segment capitalized.
 *
 * Only unaccented ASCII letters and digits are preserved. Characters
 * that do not decompose into ASCII equivalents are treated as separators.
 *
 * @param value The string to convert, or `undefined`.
 * @returns The camelCase string, or `undefined` if the input is undefined.
 *
 * @example
 * toCamelCase('Stallion Score'); // 'stallionScore'
 * toCamelCase('Étalon Score'); // 'etalonScore'
 * toCamelCase('Crème Brûlée'); // 'cremeBrulee'
 * toCamelCase('Horse-Racing-History'); // 'horseRacingHistory'
 * toCamelCase('horse_racing_history'); // 'horseRacingHistory'
 * toCamelCase(undefined); // undefined
 */
export function toCamelCase(value: string): string;
export function toCamelCase(value: undefined): undefined;
export function toCamelCase(value: string | undefined): string | undefined;
export function toCamelCase(value: string | undefined): string | undefined {
    return value
        ?.trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .split(/[^A-Za-z0-9]+/)
        .map((sub, index) => index === 0 ? sub : sub.charAt(0).toUpperCase() + sub.substring(1))
        .join('');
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

/**
 * Converts a currency string into a number.
 *
 * Removes dollar signs before delegating numeric conversion to `toNumber`.
 *
 * @param value The currency string to convert, or `undefined`.
 * @returns The numeric value, or `undefined` if the input is missing,
 * empty, or cannot be converted to a valid number.
 *
 * @example
 * toCurrency('$1,234.56'); // 1234.56
 * toCurrency('$500'); // 500
 * toCurrency('invalid'); // undefined
 * toCurrency(undefined); // undefined
 */
export function toCurrency(value: string | undefined): number | undefined {
    return toNumber(value?.replace(/\$/g, ''));
}

/**
 * Converts a numeric string into a number.
 *
 * Removes thousands separators (commas) and surrounding whitespace
 * before conversion. Empty, undefined, or invalid inputs return `undefined`.
 *
 * @param value The numeric string to convert, or `undefined`.
 * @returns The numeric value, or `undefined` if the input is missing,
 * empty, or cannot be converted to a valid number.
 *
 * @example
 * toNumber('1,234.56'); // 1234.56
 * toNumber('500'); // 500
 * toNumber(''); // undefined
 * toNumber('invalid'); // undefined
 * toNumber(undefined); // undefined
 */
export function toNumber(value: string | undefined): number | undefined {
    if (value == null)
        return undefined;

    const numVal = Number(
        value
            .trim()
            .replace(/,/g, '')
            .replace(/(?<=\d)(?:st|nd|rd|th)$/i, '')
    );

    return Number.isNaN(numVal) ? undefined : numVal;
}