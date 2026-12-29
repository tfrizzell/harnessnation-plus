import { seasonsBetween } from '../../lib/utils.js';

/**
 * Represents an age restriction or eligibility range for a race.
 */
export type AgeCondition = '2yo' | '3yo' | '2-4yo' | '4-5yo' | '5yo+' | '6yo+';

/**
 * Identifies the conference associated with a race.
 */
export type Conference = 'AU' | 'CA' | 'EU' | 'US';

/**
 * Represents the racing gait required for a race.
 */
export type GaitCondition = 'trot' | 'pace';

/**
 * Identifies the size of a racing track.
 */
export type TrackSize = 'full' | 'half';

/**
 * Represents a race, including its conditions, track information, purse,
 * and racing results.
 */
export interface Race {
    /** The race's Harness Nation ID. */
    id: number;

    /** The date the race was held. */
    date: Date;

    /**
     * The conference the race was held in.
     */
    conference: Conference;

    /** The race's name or classification. */
    name: string;

    /** Whether the race is a stakes race. */
    stake: boolean;

    /** Whether the race is an elimination race. */
    elim: boolean;

    /** The eligible age group for the race. */
    age: AgeCondition;

    /** The race's conditions. */
    condition: string;

    /** The gait of the race. */
    gait: GaitCondition;

    /** The size classification of the track. */
    trackSize: TrackSize;

    /** The track condition at the time of the race. */
    trackCondition: string;

    /** The race's purse. */
    purse: number;

    /** The horse's finishing position. */
    finish: number;

    /** The horse's recorded race time. */
    time: number;

    /** The horse's earnings. */
    earnings: number;
}

/**
 * Summarizes a horse's racing starts, finishes, and estimated earnings.
 */
export interface RaceSummary {
    /** The total number of starts. */
    starts: number;

    /** The number of first-place finishes. */
    firsts: number;

    /** The number of second-place finishes. */
    seconds: number;

    /** The number of third-place finishes. */
    thirds: number;

    /** The total estimated earnings. */
    earnings: number;
}

/**
 * Defines a race list array type with convenience functions to quickly find or compute
 * key pieces of data.
 */
export class RaceList extends Array<Race> {
    static override from<T extends Race>(
        iterable: Iterable<T> | ArrayLike<T>
    ): RaceList;

    static override from<T>(
        iterable: Iterable<T> | ArrayLike<T>,
        mapFn: (value: T, index: number) => Race,
        thisArg?: unknown
    ): RaceList;

    static override from<T>(
        iterable: Iterable<T> | ArrayLike<T>,
        mapFn?: (value: T, index: number) => Race,
        thisArg?: unknown
    ): RaceList {
        if (mapFn)
            return new RaceList(...Array.from(iterable, mapFn, thisArg));

        return new RaceList(...Array.from(iterable) as Array<Race>);
    }

    override filter<S extends Race>(
        predicate: (value: Race, index: number, array: Array<Race>) => value is S,
        thisArg?: unknown
    ): Array<S>;

    override filter(
        predicate: (value: Race, index: number, array: Array<Race>) => unknown,
        thisArg?: unknown
    ): RaceList;

    override filter(
        predicate: (value: Race, index: number, array: Array<Race>) => unknown,
        thisArg?: unknown
    ): RaceList {
        return new RaceList(...super.filter(predicate, thisArg));
    }

    override slice(start?: number, end?: number): RaceList {
        return new RaceList(...super.slice(start, end));
    }

    override splice(start: number, deleteCount?: number, ...items: Array<Race>): RaceList {
        const removed = arguments.length === 1
            ? super.splice(start)
            : super.splice(start, deleteCount ?? 0, ...items);

        return new RaceList(...removed);
    }

    /**
     * Finds the age a horse was during a given race.
     * 
     * @param race - The race to find the age of.
     * @param ageRef - A race to use as an age reference.
     * @returns The age the horse was during the race.
     */
    findAge(race: Race | undefined, ageRef?: Race): number | undefined {
        if (race == undefined)
            return undefined;

        if (/^[23]yo$/i.test(race.age))
            return parseInt(race.age.charAt(0));

        ageRef ??= this.findAgeRef();

        return (
            ageRef == null
                ? undefined
                : parseInt(ageRef.age.charAt(0)) + seasonsBetween(ageRef.date, race.date)
        );
    }

    /**
     * Finds a race that is appropriate to use as an age reference.
     * 
     * @returns A race that is appropriate to use as an age reference.
     */
    findAgeRef(): Race | undefined {
        return this.find((race, index, races) =>
            /^[23]yo$/i.test(race.age)
            || (
                index < races.length - 1
                && !race.stake
                && /^5yo\+$/i.test(race.age)
                && /^2-4yo$/i.test(races[index + 1].age)
            )
        );
    }

    /**
     * Finds the fastest race in the list.
     * 
     * @param predicate - An optional predicate used to filter the races.
     * @returns The fastest race in the list, filtered by the predicate if given.
     */
    findFastestRace(
        predicate?: (value: Race, index: number, array: Array<Race>) => boolean
    ): Race | undefined {
        return (
            predicate == null
                ? this.slice()
                : this.filter(predicate)
        )
            .sort((a, b) => b.time - a.time)
            .pop();
    }

    /**
     * Finds the fastest win in the race list.
     * 
     * @param predicate - An optional predicate used to filter the races.
     * @returns The fastest win in the race list, filtered by the predicate if given.
     */
    findFastestWin(
        predicate?: (value: Race, index: number, array: Array<Race>) => boolean
    ): Race | undefined {
        return this.findFastestRace(
            (race, index, races): boolean =>
                race.finish === 1
                && predicate?.(race, index, races) !== false
        );
    }

    /**
     * Calculates the total earnings of the race list.
     * 
     * @param predicate - An optional predicate used to filter the races.
     * @returns The total earnings of the race list, filtered by the predicate if given.
     */
    getEarnings(
        predicate?: (value: Race, index: number, array: Array<Race>) => boolean
    ): number {
        return (
            predicate == null
                ? this
                : this.filter(predicate)
        ).reduce((earnings, race) => earnings + race.earnings, 0);
    }

    /**
     * Calculates the number of starts of the race list.
     * 
     * @param predicate - An optional predicate used to filter the races.
     * @returns The number of starts of the race list, filtered by the predicate if given.
     */
    getStarts(predicate?: (
        value: Race, index: number, array: Array<Race>) => boolean
    ): number {
        return predicate == null
            ? this.length
            : this.filter(predicate).length;
    }

    /**
     * Calculates a summary of starts, finishes, and estimated earnings.
     *
     * @param predicate - An optional predicate used to select races.
     * @returns A summary of the selected races.
     */
    getSummary(
        predicate?: (value: Race, index: number, array: Array<Race>) => boolean
    ): RaceSummary {
        return (
            predicate == null
                ? this
                : this.filter(predicate)
        ).reduce<RaceSummary>(
            ({ starts, firsts, seconds, thirds, earnings }, race) => ({
                starts: starts + 1,
                firsts: firsts + (race.finish === 1 ? 1 : 0),
                seconds: seconds + (race.finish === 2 ? 1 : 0),
                thirds: thirds + (race.finish === 3 ? 1 : 0),
                earnings: earnings + race.earnings,
            }),
            {
                starts: 0,
                firsts: 0,
                seconds: 0,
                thirds: 0,
                earnings: 0
            }
        );
    }

    /**
     * Calculates the number of wins of the race list.
     * 
     * @param predicate - An optional predicate used to filter the races.
     * @returns The number of wins of the race list, filtered by the predicate if given.
     */
    getWins(
        predicate?: (value: Race, index: number, array: Array<Race>) => boolean
    ): number {
        return this.filter(
            (value: Race, index: number, array: Array<Race>): boolean =>
                value.finish === 1 && predicate?.(value, index, array) !== false
        ).length;
    }
}
