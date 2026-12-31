import type { AgeCondition, Conference, Gait, HorseBarn, HorseBreedingGrade, HorseGait, HorseGender, TrackSize } from '@domain';

const number = String.raw`(?:\d+|\d{1,3}(?:,\d{3})+)`;
const recordPattern = new RegExp(`^(${number})-(${number})-(${number})-(${number})$`);

/**
 * Parses a racing record into its individual result counts.
 *
 * The record is expected to contain four hyphen-separated values representing starts, first-place 
 * finishes, second-place finishes, and third-place finishes, respectively. Commas are accepted as 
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
        .match(recordPattern)
        ?.slice(1)
        .map(toNumber) ?? [];

    return [starts ?? 0, firsts ?? 0, seconds ?? 0, thirds ?? 0];
}

/**
 * Converts a minutes-and-seconds time string into seconds, rounded to two decimal places.
 *
 * @param time - The time string in `minutes:seconds` format (e.g. `"1:23.45"`).
 * @returns The equivalent time in seconds, rounded to two decimal places.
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
 * Converts a textual age condition into its normalized representation.
 *
 * The input is trimmed and compared case-insensitively.
 *
 * @param value The age condition string (e.g. `"2yo"` or `"2-4yo"`).
 * @returns The corresponding age condition.
 * @throws {Error} If the age condition is unsupported.
 */
export function toAgeCondition(value: string): AgeCondition {
    switch (value.trim().toLowerCase()) {
        case '2yo': return '2yo';
        case '2-4yo': return '2-4yo';
        case '3yo': return '3yo';
        case '4-5yo': return '4-5yo';
        case '4yo+': return '4yo+';
        case '5yo+': return '5yo+';
        case '6yo+': return '6yo+';
        default: throw new Error(`Unsupported age condition: ${value}`);
    }
}

/**
 * Extracts a cache key from a URL or Request.
 *
 * The resulting key consists of the URL's pathname and query string. The origin and fragment are 
 * excluded.
 * 
 * String inputs must be absolute URLs.
 *
 * @param url - A URL, URL string, or Request object.
 * @returns The URL's pathname and query string.
 */
export function toCacheKey(url: string | URL | globalThis.Request): string {
    if (url instanceof globalThis.Request)
        url = url.url;

    if (typeof url === 'string')
        url = new URL(url);

    return `${url.pathname}${url.search}`;
}

/**
 * Converts a string into camelCase by normalizing whitespace, separators, and accented characters.
 *
 * The input is trimmed, decomposed using Unicode normalization (NFD), and stripped of combining 
 * diacritical marks. It is then converted to lowercase, split on sequences of non-alphanumeric 
 * characters, and joined without separators, with the first character of each subsequent segment 
 * capitalized.
 *
 * Only unaccented ASCII letters and digits are preserved. Characters that do not decompose into 
 * ASCII equivalents are treated as separators.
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
 * Converts a textual conference identifier into its normalized representation.
 *
 * The first two characters are used to identify the conference, allowing longer values such as 
 * `"Australia"` or `"United States"` to be accepted. The input is trimmed and compared 
 * case-insensitively.
 *
 * @param value The conference string (e.g. `"AU"` or `"Australia"`).
 * @returns The corresponding conference code.
 * @throws {Error} If the conference is unsupported.
 */
export function toConference(value: string): Conference {
    switch (value.trim().toLowerCase().substring(0, 2)) {
        case 'au': return 'AU';
        case 'ca': return 'CA';
        case 'eu': return 'EU';
        case 'us': return 'US';
        default: throw new Error(`Unsupported conference: ${value}`);
    }
}

/**
 * Converts a dollar-denominated currency string into a number.
 *
 * Removes dollar signs before delegating numeric conversion to `toNumber`.
 *
 * @param value - The currency string to convert, or `undefined`.
 * @returns The numeric value, or `undefined` if the input is missing, empty, or cannot be
 *          converted to a valid number.
 */
export function toCurrency(value: string | undefined): number | undefined {
    return toNumber(value?.replace(/\$/g, ''));
}

/**
 * Converts a gait description into a normalized gait.
 *
 * Accepts `"pace"` or `"trot"`, ignoring case and surrounding whitespace.
 *
 * @param value - The gait description to convert.
 * @returns The normalized gait.
 * @throws {Error} If the gait description is unsupported.
 */
export function toGait(value: string): Gait {
    switch (value.trim().toLowerCase()) {
        case 'pace': return 'pace';
        case 'trot': return 'trot';
        default: throw new Error(`Unsupported gait: ${value}`);
    }
}

/**
 * Converts a Harness Nation stable value into a normalized horse barn.
 *
 * Accepts `"main"`, `"breeding"`, or `"retired"`, with an optional `" stable"` suffix.
 *
 * @param value - The raw stable value (e.g. `"Main"` or `"Main Stable"`).
 * @returns The normalized horse barn.
 * @throws {Error} If the stable value is unsupported.
 */
export function toHorseBarn(value: string): HorseBarn {
    switch (value.trim().toLowerCase().replace(/ stable$/, '')) {
        case 'main': return 'main';
        case 'breeding': return 'breeding';
        case 'retired': return 'retired';
        default: throw new Error(`Unsupported stable: ${value}`);
    }
}

/**
 * Converts a breeding grade description into a normalized horse breeding grade.
 *
 * Accepts `"A+"`, `"A"`, `"B+"`, `"B"`, `"C+"`, `"C"`, `"D+"`, `"D"`, and `"E+"`, ignoring case 
 * and surrounding whitespace.
 *
 * @param value - The breeding grade description, or `undefined`.
 * @returns The normalized breeding grade, or `null` if the value is undefined.
 * @throws {Error} If the breeding grade is unsupported.
 */
export function toHorseBreedingGrade(value: string | undefined): HorseBreedingGrade | null {
    switch (value?.trim().toLowerCase()) {
        case 'a+': return 'A+';
        case 'a': return 'A';
        case 'b+': return 'B+';
        case 'b': return 'B';
        case 'c+': return 'C+';
        case 'c': return 'C';
        case 'd+': return 'D+';
        case 'd': return 'D';
        case 'e+': return 'E+';
        case undefined: return null;
        default: throw new Error(`Unsupported breeding grade: ${value}`);
    }
}

/**
 * Converts a gait preference description into a normalized horse gait.
 *
 * Accepts `"pace"`, `"trot"`, or either ordering of `"pace or trot"`, ignoring case and 
 * surrounding whitespace.
 *
 * @param value - The gait preference description.
 * @returns The normalized horse gait (`"pace"`, `"trot"`, or `"both"`).
 * @throws {Error} If the gait description is unsupported.
 */
export function toHorseGait(value: string): HorseGait {
    switch (value.trim().toLowerCase()) {
        case 'pace or trot':
        case 'trot or pace': return 'both';
        case 'pace': return 'pace';
        case 'trot': return 'trot';
        default: throw new Error(`Unsupported horse gait: ${value}`);
    }
}

/**
 * Converts a Harness Nation horse gender value into a normalized {@link HorseGender}.
 *
 * @param value - The raw gender value (e.g. "Colt", "Stallion", "Filly", "Mare", or "Gelding").
 * @returns The normalized horse gender.
 * @throws {Error} If the gender value is unsupported.
 */
export function toHorseGender(value: string): HorseGender {
    switch (value.trim().toLowerCase()) {
        case 'colt':
        case 'stallion': return 'male';
        case 'filly':
        case 'mare': return 'female';
        case 'gelding': return 'gelding';
        default: throw new Error(`Unsupported gender: ${value}`);
    }
}

/**
 * Converts a numeric string into a number.
 *
 * Removes thousands separators, surrounding whitespace, and trailing ordinal suffixes before 
 * conversion. Empty, undefined, or invalid inputs return `undefined`.
 *
 * @param value - The numeric string to convert, or `null` or `undefined`.
 * @returns The numeric value, or `undefined` if the input is missing, empty, or cannot be
 *          converted to a finite number.
 */
export function toNumber(value: string | null | undefined): number | undefined {
    if (value == null)
        return undefined;

    const normalized = value
        .trim()
        .replace(/,/g, '')
        .replace(/(?<=\d)(?:st|nd|rd|th)$/i, '');

    if (!normalized)
        return undefined;

    const numVal = Number(normalized);
    return Number.isFinite(numVal) ? numVal : undefined;
}

/**
 * Converts a track size description into a normalized track size.
 *
 * Accepts `"full"` or `"full mile"`, and `"half"` or `"half mile"`, ignoring case, surrounding 
 * whitespace, and hyphens.
 *
 * @param value - The track size description.
 * @returns The normalized track size.
 * @throws {Error} If the track size description is unsupported.
 */
export function toTrackSize(value: string): TrackSize {
    switch (value.trim().toLowerCase().replaceAll('-', ' ')) {
        case 'full':
        case 'full mile': return 'full mile';
        case 'half':
        case 'half mile': return 'half mile';
        default: throw new Error(`Unsupported track size: ${value}`);
    }
}