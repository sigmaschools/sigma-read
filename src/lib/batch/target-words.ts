/**
 * Target words: two or three general words in an article at Levels 3 to 6 that a reader may not
 * know yet, left undefined but with enough around each one (an example, a contrast, a restatement,
 * a result) that a careful reader can work out what it means. Reading tests ask exactly this, and
 * a reader gets better at it only by meeting such words in text worth reading. The student sees
 * nothing different; tapping a word still defines it, and that lookup is saved (word_lookups).
 *
 * The base article's writer picks the words and names them; adaptations to the other levels keep
 * them. Only the words found in the finished text are stored (article_cache.target_words), since a
 * rewrite may drop one. Pure functions, no database.
 */

export const TARGET_WORD_LEVELS: readonly number[] = [3, 4, 5, 6];

export const MAX_TARGET_WORDS = 3;

export function wantsTargetWords(level: number): boolean {
  return TARGET_WORD_LEVELS.includes(level);
}

/** The writer's brief for a new article at this level; nothing below Level 3 */
export function targetWordsLine(level: number): string {
  if (!wantsTargetWords(level)) return "";
  return `\nWORDS TO WORK OUT: Use 2 or 3 general words a reader at this level may not know yet: words that work in any subject, like "scarce", "reluctant", "abandon" or "gradual", not the topic's own terms, names or jargon. Don't define them, in a dash, in parentheses, or with "which means". Instead put enough around each one (an example, a contrast, a restatement, or what happened as a result) that a careful reader can work out what it means. Use each where it fits the story naturally, never forced in.\n`;
}

/** The line that asks the writer to name those words, inside the output JSON */
export const TARGET_WORDS_FIELD = `"target_words": ["the 2 or 3 words to work out, exactly as they appear in the body"],`;

/** For an adaptation or a rewrite: keep the base article's words, still undefined */
export function keepTargetWordsLine(words: readonly string[] | null | undefined, level: number): string {
  if (!words?.length || !wantsTargetWords(level)) return "";
  return `\n- Keep these words, and keep them undefined, with the clues around them that let a reader work out what they mean: ${words.map(w => `"${w}"`).join(", ")}.`;
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whether the word, or a simple inflection of it (s, es, ed, d, ing, ly), appears in the text */
export function appearsIn(text: string, word: string): boolean {
  const w = word.trim().toLowerCase();
  if (!w) return false;
  // "gradual" also matches "gradually"; "abandon" matches "abandoned"; a final e may drop ("scarce" → "scarcity" is not counted)
  const stem = w.endsWith("e") ? `${escape(w.slice(0, -1))}(?:e|ed|es|ing)` : escape(w);
  return new RegExp(`(?<![\\p{L}])${stem}(?:s|es|ed|d|ing|ly)?(?![\\p{L}])`, "iu").test(text);
}

/** The words the writer named that are really in the text: trimmed, at most three, no repeats */
export function targetWordsIn(raw: unknown, text: string): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const word = item.trim().replace(/^["'“”]+|["'“”.,;:!?]+$/g, "");
    if (!word || word.split(/\s+/).length > 2) continue;
    if (out.some(w => w.toLowerCase() === word.toLowerCase())) continue;
    if (appearsIn(text, word)) out.push(word);
    if (out.length === MAX_TARGET_WORDS) break;
  }
  return out;
}

/** What to store: the words, or null when there are none (so an empty list never looks like a choice) */
export function storedTargetWords(words: readonly string[] | null | undefined): string | null {
  return words?.length ? JSON.stringify(words) : null;
}
