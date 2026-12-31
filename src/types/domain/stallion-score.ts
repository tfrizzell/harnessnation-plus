/**
 * Represents the HarnessNation+ stallion scoring data for a horse.
 */
export interface StallionScore {
    /** The composite stallion score, or `null` if it cannot be calculated. */
    value: number | null;

    /** The confidence level of the breeding score, between 0 and 1. */
    confidence: number;

    /** The racing performance score, or `null` if unavailable. */
    racing: number | null;

    /** The breeding performance score, or `null` if unavailable. */
    breeding: number | null;

    /** The bloodline score, or `null` if unavailable. */
    bloodline: number | null;
}