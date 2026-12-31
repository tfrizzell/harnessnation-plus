import type { Ancestor, Horse, HorseReference, Progeny, ProgenyReport, StableReference } from '@domain';
import type { DOMNode } from '@vendor/domparser';
import type { CacheStore } from './cache';

import { RaceList } from '../types/domain/index.js';
import { IndexedDBCache } from './cache.js';

import {
    parseRecord,
    timeToSeconds,
    toCacheKey,
    toCamelCase,
    toCurrency,
    toHorseBreedingGrade,
    toHorseGait,
    toHorseGender,
    toHorseBarn,
    toTrackSize,
    toNumber,
    toConference,
    toAgeCondition,
} from './converters.js';

import { parseHTML, querySelector, querySelectorAll } from './parser.js';

/**
 * Represents a record of string values keyed by field name.
 *
 * Individual fields may be undefined when their values cannot be extracted.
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
     * Minimum cooling period in milliseconds after receiving a `429 Too Many Requests` response.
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
 * Extends the native {@link RequestInit} interface with additional options for response caching
 * and automatic retry handling.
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
     * Determines whether a response with the specified HTTP status code should trigger an
     * automatic retry.
     *
     * When omitted, the client uses its default retryable status codes.
     */
    retryOn?: (status: number) => boolean;
}

/**
 * Client for fetching and parsing HarnessNation resources.
 *
 * Provides response caching, automatic retry handling, and HTML normalization.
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
     * @param options Configuration overrides for request backoff and response caching.
     */
    constructor(options: HarnessNationAPIOptions = {}) {
        if (options.backoffBaseDelay != null && options.backoffBaseDelay < 5_000)
            console.warn(`%capi/client.ts%c     backoffTimeout=${options.backoffBaseDelay} is below minimum value of 5_000`, 'color:#406e8e;font-weight:bold;', '');

        this.#backoffBaseDelay = options.backoffBaseDelay ?? this.#backoffBaseDelay;
        this.#cache = new IndexedDBCache(options.cacheTTL);
    }

    /** @returns The date and time of the most recent outbound request, if any. */
    get lastRequestAt(): Date | undefined {
        return this.#lastRequestAt;
    }

    /**
     * @returns The total number of outbound requests dispatched during this instance's lifetime.
     */
    get requestCount(): number {
        return this.#requestCount;
    }

    /**
     * Fetches a resource using the native Fetch API, with automatic retry handling, response
     * caching, and HTML normalization.
     *
     * Returns a cached response when available and caching has not been bypassed. Fresh
     * responses are stored in the cache.
     *
     * @param input The URL or request to fetch.
     * @param init Optional fetch configuration, including caching and retry options.
     * @returns A promise resolving to the normalized response HTML.
     * @throws {Error} If the request fails or a non-retriable HTTP response is received.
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
     * Fetches and parses a horse's profile information.
     *
     * Extracts the horse's identity, pedigree references, ownership, preferences, racing
     * performance, and achievements.
     *
     * @param id The horse's unique identifier.
     * @param refresh Whether to bypass the response cache. Defaults to `false`.
     * @returns A promise resolving to the parsed horse.
     * @throws {Error} If the profile cannot be fetched or its required information cannot be
     *                 parsed.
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

        const preferences = querySelectorAll(doc, '.hn-horse-preferences .hn-horse-preference-item')
            .reduce<DataRecord>((preferences, el) => {
                const label = el.querySelector('dt')?.textContent.trim();

                return !label ? preferences : {
                    ...preferences,
                    [toCamelCase(label)]: el.querySelector('dd')?.textContent.trim(),
                };
            }, {});

        if (
            !horseId ||
            !horseName ||
            !ownerEl ||
            !ownerId ||
            !breederEl ||
            !breederId ||
            !facts.age ||
            !facts.gender ||
            !facts.location ||
            !preferences.gait ||
            !preferences.track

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
            damSire: ancestors[2] ?? null,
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
            gait: toHorseGait(preferences.gait),
            trackSize: toTrackSize(preferences.track),
            stable: toHorseBarn(facts.location),
            starts,
            wins: firsts,
            places: seconds,
            shows: thirds,
            earnings: toCurrency(performance.lifetimeEarnings) ?? 0,
            stakesEarnings: toCurrency(performance.lifetimeStakesEarnings) ?? 0,
            stakesFinalStarts: stakesStarts,
            stakesFinalWins: stakesFirsts,
            stakesFinalPlaces: stakesSeconds,
            stakesFinalShows: stakesThirds,
            stakesFinalEarnings: toCurrency(performance.lifetimeStakesFinalsEarnings) ?? 0,
            mark: !facts.lifetimeMark?.trim() ? null : timeToSeconds(facts.lifetimeMark),
            breedingGrade: toHorseBreedingGrade(doc.querySelector('.hn-roster-grade')?.textContent.trim()),
            hallOfFame: doc.querySelector('.hn-hof-trophy') != null,
            overallAwardWinner: doc.querySelector('.hn-profile-trophy[aria-label="Overall annual awards"]') != null,
            conferenceAwardWinner: doc.querySelector('.hn-profile-trophy[aria-label="Conference annual awards"]') != null,
            stakesWinner: stakesFirsts > 0,
            stakesRunnerUp: stakesSeconds > 0,
            stakesThirdPlace: stakesThirds > 0,
        };
    }

    /**
     * Fetches and parses a horse's pedigree.
     *
     * Returns ancestors in pedigree order, including unpopulated positions.
     *
     * @param id The horse's unique identifier.
     * @param refresh Whether to bypass the response cache. Defaults to `false`.
     * @returns A promise resolving to the horse's ancestors.
     * @throws {Error} If the pedigree contains invalid or unparseable ancestor information.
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
                const generation = toNumber(el.getAttribute('data-generation'));
                const unknown = el.getAttribute('data-unknown');

                if (!type || !generation)
                    throw new Error(`Unable to parse horse ${id}`);

                if (type !== 'sire' && type !== 'dam')
                    throw new Error(`Unexpected ancestor type: ${type}`);

                if (unknown != null) {
                    return {
                        type,
                        generation,
                        position: index,
                    };
                }

                const nameEl = el.querySelector('.hn-pedigree-name');
                const horseId = toNumber(nameEl?.getAttribute('href')?.split('/').pop());
                const horseName = nameEl?.textContent;
                const mark = el.querySelector('.hn-pedigree-meta')?.textContent.replace(/.*?Mark:\s*(\d+:\d+\.\d+).*/i, '$1');
                const achievements = el.querySelector('.hn-pedigree-achievements');

                if (!horseId || !horseName)
                    throw new Error(`Unable to parse pedigree for horse ${id}`);

                return {
                    id: horseId,
                    name: horseName.trim(),
                    mark: !mark ? null : timeToSeconds(mark),
                    hallOfFame: achievements?.querySelector('[aria-label="Hall of Fame"]') != null,
                    overallAwardWinner: achievements?.querySelector('[aria-label="Overall annual awards"]') != null,
                    conferenceAwardWinner: achievements?.querySelector('[aria-label="Conference annual awards"]') != null,
                    stakesWinner: achievements?.querySelector('[aria-label="Stakes final wins"]') != null,
                    stakesRunnerUp: achievements?.querySelector('[aria-label="Stakes final seconds"]') != null,
                    stakesThirdPlace: achievements?.querySelector('[aria-label="Stakes final thirds"]') != null,
                    type,
                    generation,
                    position: index,
                };
            });
    }

    /**
     * Fetches and parses a horse's complete progeny list.
     *
     * Automatically retrieves subsequent pages when the progeny list is paginated. Duplicate
     * horses encountered across pages are excluded.
     *
     * @param id The horse's unique identifier.
     * @param refresh Whether to bypass the response cache. Defaults to `false`.
     * @returns A promise resolving to the horse's progeny.
     * @throws {Error} If a progeny entry cannot be parsed.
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
                    gait,
                    trackSize,
                ] = row.children[3].textContent
                    .trim()
                    .match(/(\d+)yo (\S+) · (\S+ Stable)(?:\s*(\S+) · (\S* Mile))?/is)
                    ?.slice(1) ?? [];

                const age = toNumber(ageString);
                const [starts, firsts, seconds, thirds] = parseRecord(row.children[4].textContent);

                const [
                    earnings,
                    stakesEarnings,
                    stakesFinalEarnings,
                ] = row.children.slice(5, 8)
                    .map(el => el.textContent.trim());

                if (
                    !refs.sire
                    || !refs.dam
                    || !refs.breeder
                    || !age
                    || !gender
                    || !stable
                )
                    throw new Error(`Unable to parse progeny list for horse ${id}`);


                const prog: Progeny = {
                    id: horseId,
                    name: horseName,
                    sire: refs.sire,
                    dam: refs.dam,
                    breeder: refs.breeder,
                    owner: refs.owner ?? null,
                    age,
                    gender: toHorseGender(gender),
                    stable: toHorseBarn(stable),
                    starts,
                    wins: firsts,
                    places: seconds,
                    shows: thirds,
                    earnings: toCurrency(earnings) ?? 0,
                    stakesEarnings: toCurrency(stakesEarnings) ?? 0,
                    stakesFinalEarnings: toCurrency(stakesFinalEarnings) ?? 0,
                    mark: !mark || mark === '-' ? null : timeToSeconds(mark),
                    breedingGrade: toHorseBreedingGrade(row.querySelector('.hn-roster-grade')?.textContent),
                    hallOfFame: row.querySelector('[aria-label="Hall of Fame"]') != null,
                    overallAwardWinner: row.querySelector('[aria-label="Overall annual awards"]') != null,
                    conferenceAwardWinner: row.querySelector('[aria-label="Conference annual awards"]') != null,
                    stakesWinner: row.querySelector('[aria-label="Stakes final wins"]') != null,
                    stakesRunnerUp: row.querySelector('[aria-label="Stakes final seconds"]') != null,
                    stakesThirdPlace: row.querySelector('[aria-label="Stakes final thirds"]') != null,
                };

                if (gait)
                    prog.gait = toHorseGait(gait);

                if (trackSize)
                    prog.trackSize = toTrackSize(trackSize);

                progeny.push(prog);
                progenyIds.push(horseId);
            }
        }

        return progeny
    }

    /**
     * Fetches and parses a horse's progeny performance report.
     *
     * Extracts aggregate statistics covering progeny numbers, racing performance, earnings, and
     * stakes finals results.
     *
     * @param id The horse's unique identifier.
     * @param refresh Whether to bypass the response cache. Defaults to `false`.
     * @returns A promise resolving to the horse's progeny report.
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
     * Fetches and parses a horse's race history.
     *
     * Extracts race details including dates, conditions, conference, track characteristics,
     * finishing positions, times, and earnings.
     *
     * @param id The horse's unique identifier.
     * @param refresh Whether to bypass the response cache. Defaults to `false`.
     * @returns A promise resolving to the horse's race history.
     * @throws {Error} If a race entry cannot be parsed.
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
                    conference: toConference(conference),
                    name: elim != null ? titleEl.textContent.trim().replace(/ Elim$/, '') : titleEl.textContent.trim(),
                    stake: el.querySelector('[title="Premium only"]') != null,
                    elim: elim != null,
                    age: toAgeCondition(age),
                    condition: condition.trim(),
                    gait: metaEls[1].textContent.trim().toLowerCase() === 'trotting' ? 'trot' : 'pace',
                    trackSize: toTrackSize(metaEls[2].textContent),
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
     * Removes expired entries from the response cache.
     *
     * @returns A promise resolving when cache pruning is complete.
     */
    async pruneCache(): Promise<void> {
        await this.#cache.prune()
    }

    /**
     * Dispatches an HTTP request using the native Fetch API.
     *
     * Applies the configured referrer and request options, tracks outbound requests, and
     * automatically retries eligible HTTP responses using exponential backoff.
     *
     * Normalizes selected HTML entities in the response text before returning it.
     *
     * @param input The URL or request to fetch.
     * @param init Optional fetch configuration, including retry options.
     * @returns A promise resolving to the normalized response HTML.
     * @throws {Error} If the request fails or the retry threshold is exceeded.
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
     * Uses the custom `retryOn` predicate when provided; otherwise, uses the client's default set
     * of retryable HTTP status codes.
     *
     * @param status The HTTP response status code.
     * @param init Optional request configuration containing a custom retry predicate.
     * @returns Whether the response status should trigger a retry.
     */
    #shouldRetry(status: number, init?: HarnessNationAPIRequestInit): boolean {
        if (init?.retryOn) return init.retryOn(status);
        return [408, 425, 429, 500, 502, 503, 504].includes(status);
    }

    /**
     * Initiates an exponential backoff cooling period after a retryable response.
     *
     * Respects the server's `Retry-After` header when valid; otherwise, calculates the delay using
     * the configured base delay and current retry count.
     *
     * Concurrent requests share the same active backoff period.
     *
     * @param res The HTTP response that triggered the backoff.
     * @returns A promise resolving when the cooling period ends.
     * @throws {Error} If the maximum retry threshold has been exceeded.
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