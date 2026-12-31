/**
 * Represents the progeny performance report for a horse, including foal
 * statistics, racing performance, lifetime records, and stakes finals results.
 */
export interface ProgenyReport {
    /** Total number of foals. */
    totalFoals: number;

    /** Total number of female foals. */
    totalFemale: number;

    /** Total number of male foals. */
    totalMale: number;

    /** Total number of progeny that have started in a race. */
    totalStarters: number;

    /** Total number of progeny that have won at least one race. */
    totalWinners: number;

    /** Total number of progeny that have finished in a placing position. */
    totalPlacers: number;

    /** Combined career earnings of all progeny. */
    totalEarnings: number;

    /** Total number of lifetime race starts by all progeny. */
    lifetimeStarts: number;

    /** Total number of first-place finishes by all progeny. */
    lifetimeFirsts: number;

    /** Total number of second-place finishes by all progeny. */
    lifetimeSeconds: number;

    /** Total number of third-place finishes by all progeny. */
    lifetimeThirds: number;

    /** Combined stakes earnings of all progeny. */
    stakesEarnings: number;

    /** Total number of progeny that have started in stakes finals. */
    stakesFinalsStarters: number;

    /** Total number of progeny that have won stakes finals. */
    stakesFinalsWinners: number;

    /** Total number of progeny that have placed in stakes finals. */
    stakesFinalsPlacers: number;

    /** Total number of stakes finals starts by all progeny. */
    stakesFinalsStarts: number;

    /** Total number of first-place finishes in stakes finals. */
    stakesFinalsFirsts: number;

    /** Total number of second-place finishes in stakes finals. */
    stakesFinalsSeconds: number;

    /** Total number of third-place finishes in stakes finals. */
    stakesFinalsThirds: number;

    /** Combined earnings from stakes finals by all progeny. */
    stakesFinalsEarnings: number;
}