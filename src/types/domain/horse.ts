import type { HorseBarn } from './barn.js';
import type { HorseGait } from './gait.js';
import type { StableReference } from './stable.js';
import type { StallionScore } from './stallion-score.js';
import type { TrackSize } from './track.js';

/**
 * Represents a horse's breeding grade.
 */
export type HorseBreedingGrade =
    | 'A+'
    | 'A'
    | 'B+'
    | 'B'
    | 'C+'
    | 'C'
    | 'D+'
    | 'D'
    | 'E+';

/**
 * Represents a horse's gender.
 */
export type HorseGender = 'male' | 'female' | 'gelding';

/**
 * Represents a reference to a horse.
 */
export interface HorseReference {
    /** The horse's Harness Nation ID. */
    id: number;

    /** The horse's registered name. */
    name: string;
}

/**
 * Represents a horse, including its parentage.
 */
export interface Horse extends HorseReference {
    /** The horse's sire, or `null` if unknown. */
    sire: HorseReference | null;

    /** The horse's dam, or `null` if unknown. */
    dam: HorseReference | null;

    /** The horse's maternal grandsire, or `null` if unknown. */
    damSire: HorseReference | null;

    /** The horse's breeder. */
    breeder: StableReference;

    /** The horse's most recent owner. */
    owner: StableReference | null;

    /** The horse's age. */
    age: number;

    /** The horse's gender. */
    gender: HorseGender;

    /** The horse's preferred gait. */
    gait: HorseGait;

    /** The horse's preferred track size. */
    trackSize: TrackSize;

    /** The horse's current stable assignment. */
    stable: HorseBarn;

    /** Number of lifetime starts. */
    starts: number;

    /** Number of lifetime first-place finishes. */
    wins: number;

    /** Number of lifetime second-place finishes. */
    places: number;

    /** Number of lifetime third-place finishes. */
    shows: number;

    /** Total lifetime race earnings. */
    earnings: number;

    /** Total lifetime earnings from stakes races. */
    stakesEarnings: number;

    /** Number of lifetime starts in stakes race finals. */
    stakesFinalStarts: number;

    /** Number of lifetime first-place finishes in stakes race finals. */
    stakesFinalWins: number;

    /** Number of lifetime second-place finishes in stakes race finals. */
    stakesFinalPlaces: number;

    /** Number of lifetime third-place finishes in stakes race finals. */
    stakesFinalShows: number;

    /** Total earnings from stakes final races. */
    stakesFinalEarnings: number;

    /** The horse's racing mark (record). */
    mark: number | null;

    /** The horse's breeding grade, or `null` if unavailable. */
    breedingGrade: HorseBreedingGrade | null;

    /** Whether the horse has been inducted into the Hall of Fame. */
    hallOfFame: boolean;

    /** Whether the horse has won an overall award. */
    overallAwardWinner: boolean;

    /** Whether the horse has won a conference award. */
    conferenceAwardWinner: boolean;

    /** Whether the horse has won a stakes race. */
    stakesWinner: boolean;

    /** Whether the horse has finished runner-up in a stakes race. */
    stakesRunnerUp: boolean;

    /** Whether the horse has finished third in a stakes race. */
    stakesThirdPlace: boolean;
}

/**
 * Represents a horse in another horse's progeny list.
 */
export interface Progeny extends Omit<
    Horse,
    'damSire' |
    'gait' |
    'trackSize' |
    'stakesFinalStarts' |
    'stakesFinalWins' |
    'stakesFinalPlaces' |
    'stakesFinalShows'
> {
    /** The horse's sire. */
    sire: HorseReference;

    /** The horse's dam. */
    dam: HorseReference;

    /** The horse's preferred gait, if available in the progeny listing. */
    gait?: HorseGait;

    /** The horse's preferred track size, if available in the progeny listing. */
    trackSize?: TrackSize;
}

/**
 * Represents a horse with additional stallion-specific data.
 */
export interface Stallion extends Horse {
    /** The HarnessNation+ stallion score and its component scores. */
    stallionScore?: StallionScore;
}