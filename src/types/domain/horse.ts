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
}