import type { Horse, HorseReference } from './horse.js';

/**
 * Represents a horse in another horse's progeny list, including its
 * lifetime racing record, earnings, and notable achievements.
 */
export interface Progeny extends Horse {
    /** The horse's sire. */
    sire: HorseReference;

    /** The horse's dam. */
    dam: HorseReference;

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