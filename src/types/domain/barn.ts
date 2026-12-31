/**
 * Represents an active stable (barn) assignment in Harness Nation.
 */
export type Barn = 'main' | 'breeding';

/**
 * Represents a horse's stable (barn) assignment, including the retired stable.
 */
export type HorseBarn = Barn | 'retired';