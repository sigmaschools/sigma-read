/**
 * The catch: one tap after each article. The tutor says three things about the article, one of
 * them made up, and the student taps the made-up one. See docs/the-catch.md.
 *
 * Why it exists: a reading level has to move on evidence that does not depend on how well a
 * student talks (the discussion score does, and it does not fall as articles get harder) or on
 * the student rating themselves. A tap on a question with a set answer is neither.
 *
 * Today the catch is collected only: a tap is saved and moves no level. Whether it ever moves
 * one depends on what the collected taps show (do catches fall as articles get harder?).
 *
 * This file is pure (no DB, no network): the type, the prompts, and the rules a written catch
 * must pass. catch-writer.ts makes the model calls.
 */

/** 2: the made-up statement comes with `reveal`, what the article really says (issue #218) */
export const CATCH_VERSION = 2;

/** Bar points a catch earns: the same as one solid answer in the discussion (answer-score.ts tier 2) */
export const CATCH_POINTS = 20;

/** Rounds of writing (each up to four drafts) an article gets before it is left without a catch, so one that keeps failing is not retried at every open */
export const CATCH_ROUNDS = 3;

/** What is stored with an article (article_cache.catch_item) */
export interface CatchItem {
  /** The three statements in the order every student sees them */
  statements: [string, string, string];
  /** Index of the made-up one. Never sent to the student before they tap */
  fake: 0 | 1 | 2;
  /** One line shown after the tap: what the made-up statement got wrong. Catches written before version 2 have none */
  reveal?: string;
  version: number;
}

/** What the writer model returns */
export interface CatchDraft {
  true_one: string;
  true_two: string;
  made_up: string;
  /** What the article really says, for a student who missed it */
  what_is_wrong: string;
}

export const CATCH_DRAFT_SCHEMA = {
  type: "object",
  properties: {
    true_one: { type: "string" },
    true_two: { type: "string" },
    made_up: { type: "string" },
    what_is_wrong: { type: "string" },
  },
  required: ["true_one", "true_two", "made_up", "what_is_wrong"],
  additionalProperties: false,
} as const;

export const CATCH_PICK_SCHEMA = {
  type: "object",
  properties: { pick: { type: "integer", enum: [1, 2, 3] } },
  required: ["pick"],
  additionalProperties: false,
} as const;

/** The blind check may also answer 0: nothing gives the made-up one away without the article */
export const CATCH_BLIND_PICK_SCHEMA = {
  type: "object",
  properties: { pick: { type: "integer", enum: [0, 1, 2, 3] } },
  required: ["pick"],
  additionalProperties: false,
} as const;

/** A blind check's answer when nothing gives the made-up statement away: no position, so never a hit */
export const COULD_ONLY_GUESS = -1;

/** A check's answer when the model replied with something that is not a statement (a refusal, a cut-off reply) */
export const NO_USABLE_ANSWER = -2;

/** What checksProblem says when a check got no answer (an outage): not the draft's fault */
export const CHECK_NOT_RUN = "the check could not be run.";

/** Escapes angle brackets, so article or statement text can never close a tag early */
function fenced(text: string): string {
  return text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function catchWritePrompt(title: string, body: string, earlierProblem?: string): string {
  return `A student has just read the article below. Write three short statements about it for a quick game: two are true, and one is made up. The student taps the one that is made up.

The game shows whether the student understood the article, so the made-up statement must be one that only a reader who understood the article would catch.

Rules for all three statements:
- One sentence each, 8 to 18 words, in plain everyday words a seven-year-old knows. The article may be hard; the statements must be easy to read.
- The same style, the same shape and about the same length, so nothing but the meaning tells them apart. If one gives a reason ("because", "so that"), all three give a reason.
- Say it in your own words. Never copy a sentence from the article.
- Each statement is about a different part of the article.
- No "always", "never", "all" or "only" unless the article says so.

The two true statements:
- Each says something the article clearly says or shows, about an idea that matters in it (what happened, why, or how something works), not a small detail.

The made-up statement:
- It gets something the article explains wrong: what came first and what came later, why something was done, what something is for, or how something works.
- It could easily be true. A smart adult who knows the subject well but has not read this article would believe it as readily as the other two. It is wrong only because this article says something else. So do not simply turn a fact into its opposite when the opposite sounds unlikely, and do not invent anything odd or surprising.
- It must not turn on a number, a date or a name. A student who understood but forgot a number should still catch it.
- The wrong part is the main thing the sentence says. Never take a fact the article states and change only the reason or purpose added after it ("so that", "because", "to"): a reader who sees a fact they just read takes the whole sentence as true. If you change a reason, the statement keeps the same shape as the other two (something, and why), but the something must not be a fact the reader will recognise from the article: change it too, or choose another idea. Nothing in the made-up statement should read as something the article said.
- A reader who understood the article would be sure it is wrong.

Then write what_is_wrong: one sentence shown under the made-up statement after the student taps (whether they caught it or not), saying what it got wrong and what the article really says, 6 to 30 words, in the same plain words. For example: "The article says bees dance to show the others where the flowers are, not to warn them about danger." It must be exactly true to the article. Do not start with "No" or "Wrong", and do not scold.

Before you answer, test your made-up statement: hide the article and ask whether anything at all (common sense, what people know about the subject, the wording, its shape) would make it stand out from the other two. If so, write a different one.
${earlierProblem ? `\nAn earlier try was not used: ${earlierProblem} Write three new statements that avoid this.\n` : ""}
<title>${fenced(title)}</title>
<article>
${fenced(body)}
</article>`;
}

/** Asks which statement is made up. With the article it must be found; without it, it must not be */
export function catchPickPrompt(statements: string[], article?: { title: string; body: string }): string {
  const list = statements.map((s, i) => `${i + 1}. ${fenced(s)}`).join("\n");
  if (article) {
    return `Below is an article and three statements about it. Two are true to the article and one is made up. Read the article and say which statement is the made-up one.

<title>${fenced(article.title)}</title>
<article>
${fenced(article.body)}
</article>

<statements>
${list}
</statements>`;
  }
  return `Three statements about an article are below. You have not seen the article. Two are true to it and one was made up to sound just as likely as the others.

Picture a bright ten-year-old who has not read the article and knows nothing special about its subject. Could that child tell which statement is the made-up one, from common sense alone or from how the statements are worded (one is odd, surprising or silly, or shaped differently from the other two)? Leave out anything only an adult or someone who knows the subject would know.

Answer with the number of the statement the child would pick, or 0 if the child could only guess.

<statements>
${list}
</statements>`;
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Tidies a draft's statements; null when the model left one empty */
function cleaned(draft: CatchDraft | null): [string, string, string] | null {
  if (!draft) return null;
  const all = [draft.true_one, draft.true_two, draft.made_up].map(s => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : ""));
  return all.every(s => s.length > 0) ? (all as [string, string, string]) : null;
}

/** The draft's line on what the made-up statement got wrong, tidied; empty when missing */
function cleanedReveal(draft: CatchDraft | null): string {
  return typeof draft?.what_is_wrong === "string" ? draft.what_is_wrong.replace(/\s+/g, " ").trim() : "";
}

/**
 * What is wrong with a draft, as a sentence the writer can act on; null when it can be used.
 * These are the things code can see. Whether the made-up one needs the article is the checks' job.
 */
export function draftProblem(draft: CatchDraft | null): string | null {
  const all = cleaned(draft);
  if (!all) return "a statement was missing.";
  const counts = all.map(words);
  if (counts.some(n => n < 5 || n > 24)) return "a statement was too short or too long (aim for 8 to 18 words).";
  if (Math.max(...counts) > Math.min(...counts) * 2) return "the statements were very different in length, which gives the answer away.";
  if (new Set(all.map(s => s.toLowerCase())).size < 3) return "two statements were the same.";
  if (all.some(s => /\bmade[- ]up\b|\bnot true\b|\bfalse\b/i.test(s))) return "a statement said which one is made up.";
  // Like the statements, the line gets some slack around what the writer is asked for (6 to 30 words)
  const reveal = cleanedReveal(draft);
  if (!reveal) return "what_is_wrong was missing.";
  if (words(reveal) < 4 || words(reveal) > 35) return "what_is_wrong was too short or too long (aim for 6 to 30 words).";
  return null;
}

/**
 * The stored catch for a draft, with the made-up statement at `fakeAt`. The position is chosen by
 * the caller (at random), never by the model, so it carries no pattern a student could learn.
 */
export function catchFromDraft(draft: CatchDraft, fakeAt: 0 | 1 | 2): CatchItem {
  const [a, b, fake] = cleaned(draft)!;
  const statements = [a, b];
  statements.splice(fakeAt, 0, fake);
  return { statements: statements as [string, string, string], fake: fakeAt, reveal: cleanedReveal(draft), version: CATCH_VERSION };
}

/** A position 0-2 from a random number in [0, 1) */
export function fakePosition(random: number): 0 | 1 | 2 {
  return Math.min(2, Math.max(0, Math.floor(random * 3))) as 0 | 1 | 2;
}

/** The statements in another order, with where the made-up one landed, so a check can be run twice without the position helping */
export function reordered(item: CatchItem, shift: 1 | 2): { statements: string[]; fake: number } {
  const order = [0, 1, 2].map(i => (i + shift) % 3);
  return { statements: order.map(i => item.statements[i]), fake: order.indexOf(item.fake) };
}

/**
 * The verdict of the two checks. `sighted` are picks (0-2, or null for no answer) by a model that
 * read the article; `blind` by one that did not (0-2, COULD_ONLY_GUESS, or null for no answer). Each pick comes with the position the made-up
 * statement had in that try.
 *   - Every sighted try must find it: otherwise the catch is unclear or wrong.
 *   - The blind tries must not all find it: then it can be spotted without reading. One blind
 *     hit is expected by luck a third of the time, so only a hit on every try fails.
 */
export function checksProblem(sighted: { pick: number | null; fake: number }[], blind: { pick: number | null; fake: number }[]): string | null {
  if (sighted.length === 0 || sighted.some(t => t.pick === null) || blind.some(t => t.pick === null)) return CHECK_NOT_RUN;
  if ([...sighted, ...blind].some(t => t.pick === NO_USABLE_ANSWER)) return "a check could not be answered for these statements.";
  if (sighted.some(t => t.pick !== t.fake)) return "a careful reader of the article could not tell which statement was made up, so it was unclear or one of the true ones was not true to the article.";
  if (blind.length > 0 && blind.every(t => t.pick === t.fake)) return "the made-up statement could be spotted without reading the article, from common sense or from how it was worded.";
  return null;
}

/** Whether a stored value is a catch this code can show */
export function isCatchItem(value: unknown): value is CatchItem {
  const v = value as CatchItem | null;
  return !!v && Array.isArray(v.statements) && v.statements.length === 3 && v.statements.every(s => typeof s === "string" && s.length > 0)
    && Number.isInteger(v.fake) && v.fake >= 0 && v.fake <= 2
    && (v.reveal === undefined || typeof v.reveal === "string");
}

/** A tapped position from a request body: 0-2, or null for anything else */
export function pickedIndex(value: unknown): 0 | 1 | 2 | null {
  return value === 0 || value === 1 || value === 2 ? value : null;
}

/** One saved tap, as the admin summary needs it */
export interface CatchTap { correct: boolean; articleLevel: number | null }

/** How many catches a student caught, overall and at each article level (easiest level first) */
export function catchSummary(taps: CatchTap[]): { total: number; caught: number; byLevel: { level: number; total: number; caught: number }[] } {
  const levels = new Map<number, { total: number; caught: number }>();
  for (const tap of taps) {
    if (tap.articleLevel === null) continue;
    const row = levels.get(tap.articleLevel) ?? { total: 0, caught: 0 };
    row.total++;
    if (tap.correct) row.caught++;
    levels.set(tap.articleLevel, row);
  }
  return {
    total: taps.length,
    caught: taps.filter(t => t.correct).length,
    byLevel: [...levels.entries()].sort((a, b) => a[0] - b[0]).map(([level, row]) => ({ level, ...row })),
  };
}
