import type { StableReference } from './stable.js';

/**
 * Represents a horse's gender.
 */
export type HorseGender = 'male' | 'female' | 'gelding';

/**
 * Represents the stable assignment of a horse.
 */
export type HorseStableStatus = 'main' | 'breeding' | 'retired';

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

    /** The horse's breeder. */
    breeder: StableReference;

    /** The horse's most recent owner. */
    owner: StableReference | null;

    /** The horse's age. */
    age: number;

    /** The horse's gender. */
    gender: HorseGender;

    /** The horse's current stable status. */
    stable: HorseStableStatus;

    /** Number of lifetime starts. */
    starts: number;

    /** Number of lifetime first-place finishes. */
    firsts: number;

    /** Number of lifetime second-place finishes. */
    seconds: number;

    /** Number of lifetime third-place finishes. */
    thirds: number;

    /** Total lifetime earnings. */
    earnings: number;

    /** Total earnings from stakes races. */
    stakesEarnings: number;

    /** Number of lifetime stakes final starts. */
    stakesFinalStarts: number;

    /** Number of lifetime first-place finishes in stakes finals. */
    stakesFinalFirsts: number;

    /** Number of lifetime second-place finishes in stakes finals. */
    stakesFinalSeconds: number;

    /** Number of lifetime third-place finishes in stakes finals. */
    stakesFinalThirds: number;

    /** Total earnings from stakes final races. */
    stakesFinalEarnings: number;

    /** The horse's racing mark (record). */
    mark: number | null;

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
    'stakesFinalStarts' |
    'stakesFinalFirsts' |
    'stakesFinalSeconds' |
    'stakesFinalThirds'
> {
    /** The horse's sire. */
    sire: HorseReference;

    /** The horse's dam. */
    dam: HorseReference;
}