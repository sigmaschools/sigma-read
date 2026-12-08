/**
 * Writes the catch for an article (catch.ts, docs/the-catch.md) and checks it before use.
 *
 * Two checks, each run twice with the statements in a different order:
 *   - a model that read the article must find the made-up statement both times (it is clear);
 *   - a model that did not read it, judging as a bright ten-year-old who does not know the subject,
 *     must not point at it both times (it takes the reading; it may answer "could only guess").
 * A catch that fails goes back to the writer with what was wrong, up to ATTEMPTS times. After
 * that the article simply has no catch: the student goes straight to the discussion.
 *
 * No DB here: the caller stores the result.
 */
import type Anthropic from "@anthropic-ai/sdk";
import { forJob } from "./models";
import { parseJsonResponse } from "./claude-json";
import {
  CATCH_BLIND_PICK_SCHEMA, CATCH_DRAFT_SCHEMA, CATCH_PICK_SCHEMA, CHECK_NOT_RUN, COULD_ONLY_GUESS, NO_USABLE_ANSWER, catchFromDraft, catchPickPrompt, catchWritePrompt, checksProblem,
  draftProblem, fakePosition, reordered, type CatchDraft, type CatchItem,
} from "./catch";

type Client = { messages: Pick<Anthropic["messages"], "create"> };

/** In a trial on live articles about four drafts in nine passed both checks, so four attempts leave about one article in ten without a catch */
const ATTEMPTS = 4;
/** A student may be waiting on this (a catch written as they open the article), so no call hangs */
const REQUEST_OPTIONS = { timeout: 45_000, maxRetries: 1 } as const;

async function pick(client: Client, statements: string[], article?: { title: string; body: string }): Promise<number | null> {
  try {
    const response = await client.messages.create(forJob("standard", {
      max_tokens: 200,
      messages: [{ role: "user" as const, content: catchPickPrompt(statements, article) }],
      output_config: { format: { type: "json_schema", schema: article ? CATCH_PICK_SCHEMA : CATCH_BLIND_PICK_SCHEMA } },
    }) as Anthropic.MessageCreateParamsNonStreaming, REQUEST_OPTIONS);
    const n = parseJsonResponse<{ pick: number }>(response as Anthropic.Message)?.pick;
    if (n === 0 && !article) return COULD_ONLY_GUESS;
    // The model answered, but not with a statement (a refusal, a cut-off reply): that is about
    // these statements, not an outage, so the draft is rejected and the round counts
    return n === 1 || n === 2 || n === 3 ? n - 1 : NO_USABLE_ANSWER;
  } catch (e) {
    console.error("Catch check failed:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Runs both checks on a catch; null when it can be used, else what was wrong */
export async function checkCatch(client: Client, item: CatchItem, article: { title: string; body: string }): Promise<string | null> {
  const orders = [reordered(item, 1), reordered(item, 2)];
  const [sighted, blind] = await Promise.all([
    Promise.all(orders.map(async o => ({ pick: await pick(client, o.statements, article), fake: o.fake }))),
    Promise.all(orders.map(async o => ({ pick: await pick(client, o.statements), fake: o.fake }))),
  ]);
  return checksProblem(sighted, blind);
}

/**
 * A checked catch for the article, or `item: null` when none passed. `unavailable` says the model
 * could not be reached (or a check could not be run), which is nobody's failed round: the caller
 * tries again another time without counting it against the article.
 * `write` and `check` may be different clients, so the two kinds of call are tracked apart.
 */
export async function writeCatch(
  clients: { write: Client; check: Client },
  title: string,
  body: string,
  random: () => number = Math.random,
): Promise<{ item: CatchItem | null; unavailable: boolean }> {
  let problem: string | undefined;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    let draft: CatchDraft | null;
    try {
      const response = await clients.write.messages.create(forJob("writer", {
        max_tokens: 4000,
        messages: [{ role: "user" as const, content: catchWritePrompt(title, body, problem) }],
        output_config: { format: { type: "json_schema", schema: CATCH_DRAFT_SCHEMA } },
      }) as Anthropic.MessageCreateParamsNonStreaming, REQUEST_OPTIONS);
      draft = parseJsonResponse<CatchDraft>(response as Anthropic.Message);
    } catch (e) {
      console.error("Catch write failed:", e instanceof Error ? e.message : e);
      return { item: null, unavailable: true };
    }
    problem = draftProblem(draft) ?? undefined;
    if (problem || !draft) continue;
    const item = catchFromDraft(draft, fakePosition(random()));
    problem = (await checkCatch(clients.check, item, { title, body })) ?? undefined;
    if (!problem) return { item, unavailable: false };
    if (problem === CHECK_NOT_RUN) return { item: null, unavailable: true };
  }
  console.log(`Catch for "${title}" not written: ${problem}`);
  return { item: null, unavailable: false };
}
