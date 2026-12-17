/**
 * Sigma Read's reading levels. Level 1 (grades 2-3, 450L) is the floor; there is no top.
 * Each level is 150L above the one before: L6 is 1200L, L7 1350L, L8 1500L, and so on, so a
 * strong reader keeps getting harder articles (owner's decision, 17 Dec 2026).
 *
 * The written guidance for each level (tutor and report prompts, the writer's vocabulary notes,
 * the grade an answer is judged against) exists for levels 1 to 6. Above 6 the level 6 wording is
 * used; only the Lexile target keeps rising.
 */

/** The lowest level: grades 2-3 */
export const LOWEST_LEVEL = 1;
/** The highest level that has its own written guidance; levels above it reuse it */
export const HIGHEST_WORDED_LEVEL = 6;
/** The highest level the admin page offers and the update API accepts (3300L): not a reading cap, only a typo guard */
export const HIGHEST_SETTABLE_LEVEL = 20;
/** Lexile distance between two neighbouring levels */
export const LEXILE_STEP = 150;
const LEVEL_1_LEXILE = 450;

/** A level as a whole number, at least 1 */
export function wholeLevel(level: number): number {
  return Math.max(LOWEST_LEVEL, Math.round(Number.isFinite(level) ? level : LOWEST_LEVEL));
}

/** The middle of a level's Lexile band: 450L at level 1, 150L more for each level above, no top */
export function lexileForLevel(level: number): number {
  return LEVEL_1_LEXILE + (wholeLevel(level) - 1) * LEXILE_STEP;
}

/** The level whose written guidance applies: the level itself up to 6, and 6 above that */
export function wordingLevel(level: number): number {
  return Math.min(HIGHEST_WORDED_LEVEL, wholeLevel(level));
}

/**
 * A level's entry in a table of writing guidance kept for levels 1 to 6. Above 6 it is level 6's
 * entry with the Lexile band moved up to the level's own, so the writer still aims higher.
 */
export function guideAt<T extends { lexile: string }>(table: Record<number, T>, level: number): T {
  const entry = table[wordingLevel(level)];
  if (wholeLevel(level) <= HIGHEST_WORDED_LEVEL) return entry;
  const middle = lexileForLevel(level);
  return { ...entry, lexile: `~${middle - 50}-${middle + 50}` };
}

/** The levels an admin can pick from: 1 to 10, and up to two past a student already higher (at most HIGHEST_SETTABLE_LEVEL) */
export function levelChoices(current: number | null): number[] {
  const top = Math.min(HIGHEST_SETTABLE_LEVEL, Math.max(10, (current ?? 0) + 2));
  return Array.from({ length: top }, (_, i) => i + 1);
}
