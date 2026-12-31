/**
 * Identifies the parental role of an ancestor in a horse's pedigree.
 */
export type AncestorType = 'sire' | 'dam';

/**
 * Represents an identified horse in a pedigree.
 */
interface KnownAncestor {
    /** The horse's Harness Nation ID. */
    id: number;

    /** The horse's registered name. */
    name: string;

    /** The horse's racing mark (record). */
    mark: number | null;

    /** Whether the horse is inducted into the Hall of Fame. */
    hallOfFame: boolean;

    /** Whether the horse has won an overall award. */
    overallAwardWinner: boolean;

    /** Whether the horse has won a conference award. */
    conferenceAwardWinner: boolean;

    /** Whether the horse has won a stakes race. */
    stakesWinner: boolean;

    /** Whether the horse has finished second in a stakes race. */
    stakesRunnerUp: boolean;

    /** Whether the horse has finished third in a stakes race. */
    stakesThirdPlace: boolean;
}

/**
 * Represents an unpopulated position in a pedigree.
 */
interface UnknownAncestor {
    id?: never;
    name?: never;
    mark?: never;
    hallOfFame?: never;
    overallAwardWinner?: never;
    conferenceAwardWinner?: never;
    stakesWinner?: never;
    stakesRunnerUp?: never;
    stakesThirdPlace?: never;
}

/**
 * Represents an ancestor in a horse's pedigree, whether identified or unpopulated.
 */
export type Ancestor = (KnownAncestor | UnknownAncestor) & {
    /** The ancestor's relationship to the horse. */
    type: AncestorType;

    /** The number of generations separating this ancestor from the horse. */
    generation: number;

    /** The ancestor's zero-based position in the pedigree chart. */
    position: number;
};