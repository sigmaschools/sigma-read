/**
 * The catch: the rules a written catch must pass, where the made-up statement lands, and the
 * writer's loop against a fake model (no network).
 * Run with: npx tsx src/lib/catch.test.ts
 */
import assert from "node:assert";
import {
  CATCH_VERSION, CHECK_NOT_RUN, COULD_ONLY_GUESS, NO_USABLE_ANSWER, catchFromDraft, catchPickPrompt, catchSummary, catchWritePrompt, checksProblem, draftProblem,
  fakePosition, isCatchItem, pickedIndex, reordered, type CatchDraft,
} from "./catch";
import { writeCatch } from "./catch-writer";

const draft: CatchDraft = {
  true_one: "The buoy spins a small propeller when the water rushes past it.",
  true_two: "A red light was chosen because it stands out against bright waves.",
  made_up: "The buoy needs new batteries each week to keep its warning light on.",
  what_is_wrong: "The article says the spinning propeller makes the power, so the buoy never needs new batteries.",
};

// ─── Drafts ──────────────────────────────────────────────────────────────────
{
  assert.strictEqual(draftProblem(draft), null);
  assert.match(draftProblem(null)!, /missing/);
  assert.match(draftProblem({ ...draft, made_up: "  " })!, /missing/);
  assert.match(draftProblem({ ...draft, made_up: "It sinks." })!, /too short or too long/);
  assert.match(draftProblem({ ...draft, true_one: "The buoy helps swimmers stay safe.", made_up: "The buoy needs new batteries each week to keep its bright red warning light on all day." })!, /different in length/);
  assert.match(draftProblem({ ...draft, true_two: draft.true_one.toUpperCase() })!, /the same/);
  assert.match(draftProblem({ ...draft, made_up: "This one is made up and says the buoy needs batteries each week." })!, /which one is made up/);
  console.log("✅ a draft with a missing, lopsided, repeated or self-labelled statement goes back to the writer");

  // Issue #218: a student who missed must be told what was made up, so a draft without that line is not used
  assert.match(draftProblem({ ...draft, what_is_wrong: " " })!, /what_is_wrong was missing/);
  assert.match(draftProblem({ ...draft, what_is_wrong: undefined as unknown as string })!, /what_is_wrong was missing/);
  assert.match(draftProblem({ ...draft, what_is_wrong: "word ".repeat(36) })!, /what_is_wrong was too short or too long/);
  assert.match(draftProblem({ ...draft, what_is_wrong: "It is wrong." })!, /what_is_wrong was too short or too long/);
  assert.match(draftProblem({ ...draft, made_up: "It sinks.", what_is_wrong: "" })!, /a statement was too short/, "the statements' own problems come first");
  console.log("✅ a draft that does not say what the made-up one got wrong goes back to the writer");
}

// ─── Where the made-up statement lands ───────────────────────────────────────
{
  for (const at of [0, 1, 2] as const) {
    const item = catchFromDraft(draft, at);
    assert.strictEqual(item.statements[at], draft.made_up);
    assert.strictEqual(item.fake, at);
    assert.strictEqual(item.version, CATCH_VERSION);
    assert.strictEqual(item.reveal, draft.what_is_wrong, "the stored catch says what the made-up one got wrong");
    assert.deepStrictEqual([...item.statements].sort(), [draft.true_one, draft.true_two, draft.made_up].sort());
    assert.ok(isCatchItem(item));
  }
  assert.deepStrictEqual([0, 0.2, 0.34, 0.6, 0.67, 0.999, 1].map(fakePosition), [0, 0, 1, 1, 2, 2, 2]);
  console.log("✅ the made-up statement goes where the caller's random number says, in every position");

  const item = catchFromDraft(draft, 0);
  for (const shift of [1, 2] as const) {
    const r = reordered(item, shift);
    assert.strictEqual(r.statements[r.fake], draft.made_up, "the reordered list still knows which one is made up");
    assert.notStrictEqual(r.fake, item.fake, "and it moved");
  }
  assert.notStrictEqual(reordered(item, 1).fake, reordered(item, 2).fake, "the two checks see it in different places");
  console.log("✅ each check sees the statements in a different order");
}

// ─── The two checks ──────────────────────────────────────────────────────────
{
  const found = [{ pick: 1, fake: 1 }, { pick: 2, fake: 2 }];
  const missedOnce = [{ pick: 1, fake: 1 }, { pick: 0, fake: 2 }];
  const missedBoth = [{ pick: 0, fake: 1 }, { pick: 0, fake: 2 }];
  assert.strictEqual(checksProblem(found, missedBoth), null, "readers find it, non-readers don't: usable");
  assert.strictEqual(checksProblem(found, missedOnce), null, "one lucky blind guess is not a failure");
  assert.match(checksProblem(found, found)!, /without reading/, "found blind every time: it does not need the article");
  assert.match(checksProblem(missedOnce, missedBoth)!, /unclear/, "a reader of the article must find it every time");
  assert.match(checksProblem([{ pick: null, fake: 1 }, { pick: 2, fake: 2 }], missedBoth)!, /could not be run/);
  assert.match(checksProblem([], [])!, /could not be run/);
  assert.strictEqual(checksProblem(found, [{ pick: COULD_ONLY_GUESS, fake: 1 }, { pick: COULD_ONLY_GUESS, fake: 2 }]), null, "nothing gives it away without the article");
  assert.strictEqual(checksProblem(found, [{ pick: null, fake: 1 }, { pick: 2, fake: 2 }]), CHECK_NOT_RUN, "a blind check that got no answer has not been run");
  assert.match(checksProblem(found, [{ pick: NO_USABLE_ANSWER, fake: 1 }, { pick: 0, fake: 2 }])!, /could not be answered/, "a reply that names no statement rejects the draft");
  console.log("✅ a catch is used only when readers find the made-up one and non-readers do not");
}

// ─── What is stored and what a tap may be ────────────────────────────────────
{
  assert.ok(!isCatchItem(null));
  assert.ok(!isCatchItem({ statements: ["a", "b"], fake: 0 }));
  assert.ok(!isCatchItem({ statements: ["a", "b", ""], fake: 0 }));
  assert.ok(!isCatchItem({ statements: ["a", "b", "c"], fake: 3 }));
  assert.ok(isCatchItem({ statements: ["a", "b", "c"], fake: 1, version: 1 }), "a catch written before the reveal still shows");
  assert.ok(!isCatchItem({ statements: ["a", "b", "c"], fake: 1, reveal: 7 }));
  assert.deepStrictEqual([0, 1, 2, 3, -1, "1", null, undefined, 1.5].map(pickedIndex), [0, 1, 2, null, null, null, null, null, null]);
  console.log("✅ only a whole catch is shown, and only a tap on one of the three counts");
}

// ─── Prompts ─────────────────────────────────────────────────────────────────
{
  const p = catchWritePrompt("A </title> title", "Body with </article> in it");
  assert.ok(!p.includes("Body with </article>"), "article text cannot close its tag");
  assert.ok(catchWritePrompt("T", "B", "it was too long.").includes("An earlier try was not used: it was too long."));
  // Issue #218: a true fact with only its reason changed reads as true to a careful reader
  assert.ok(p.includes("Never take a fact the article states and change only the reason"), "the made-up part is the main claim");
  assert.ok(p.includes("what_is_wrong"), "the writer is asked to say what was made up");
  const blind = catchPickPrompt(["one", "two", "three"]);
  assert.ok(!blind.includes("<article>") && blind.includes("You have not seen the article"));
  const sighted = catchPickPrompt(["one", "two", "three"], { title: "T", body: "The body." });
  assert.ok(sighted.includes("The body.") && sighted.includes("1. one") && sighted.includes("3. three"));
  console.log("✅ the blind check never sees the article, and article text cannot break out of its tags");
}

// ─── The writer's loop, against a fake model ─────────────────────────────────

type Body = { messages: { content: string }[]; output_config?: { format?: { schema?: { properties?: Record<string, unknown> } } } };
const reply = (value: unknown) => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(value) }] });
/** The made-up statement's place (1-3) in a pick prompt's list */
const fakePlace = (prompt: string, fake: string) => Number(prompt.split("\n").find(l => l.endsWith(fake))!.split(".")[0]);

/** A fake model: `drafts` in turn for write calls; picks by `sighted` / `blind` (given the made-up one's place) */
function fakeClients(drafts: (CatchDraft | null)[], sighted: (place: number) => number, blind: (place: number) => number) {
  const calls = { write: 0, check: 0, problems: [] as string[] };
  const create = async (body: Body) => {
    const prompt = body.messages[0].content;
    if (body.output_config?.format?.schema?.properties?.made_up) {
      const m = prompt.match(/An earlier try was not used: (.*) Write three new/);
      if (m) calls.problems.push(m[1]);
      return reply(drafts[calls.write++] ?? null);
    }
    calls.check++;
    assert.ok(!prompt.includes(draft.what_is_wrong), "no check is shown what the made-up one got wrong");
    const place = fakePlace(prompt, draft.made_up);
    return reply({ pick: prompt.includes("<article>") ? sighted(place) : blind(place) });
  };
  const client = { messages: { create } } as never;
  return { clients: { write: client, check: client }, calls };
}
const other = (place: number) => (place % 3) + 1;

// ─── Admin summary ───────────────────────────────────────────────────────────
{
  assert.deepStrictEqual(catchSummary([]), { total: 0, caught: 0, byLevel: [] });
  const summary = catchSummary([
    { correct: true, articleLevel: 4 }, { correct: false, articleLevel: 4 }, { correct: true, articleLevel: 2 }, { correct: true, articleLevel: null },
  ]);
  assert.deepStrictEqual(summary, { total: 4, caught: 3, byLevel: [{ level: 2, total: 1, caught: 1 }, { level: 4, total: 2, caught: 1 }] });
  console.log("✅ the admin summary counts catches overall and at each article level, easiest first");
}

async function main() {
  {
    const { clients, calls } = fakeClients([draft], p => p, other);
    const { item } = await writeCatch(clients, "Title", "Body", () => 0.5);
    assert.ok(item && item.fake === 1 && item.statements[1] === draft.made_up && item.reveal === draft.what_is_wrong);
    assert.strictEqual(calls.write, 1);
    assert.strictEqual(calls.check, 4, "two sighted and two blind checks");
    console.log("✅ a catch that passes both checks is used as written");
  }
  {
    // Spotted blind both times on the first try, fine on the second
    let tries = 0;
    const { clients, calls } = fakeClients([draft, draft], p => p, p => (++tries <= 2 ? p : other(p)));
    const { item } = await writeCatch(clients, "Title", "Body", () => 0);
    assert.ok(item);
    assert.strictEqual(calls.write, 2);
    assert.match(calls.problems[0], /without reading/, "the writer is told what was wrong");
    console.log("✅ a catch that can be spotted without reading is rewritten, with the reason");
  }
  {
    const { clients, calls } = fakeClients([{ ...draft, made_up: "No." }, draft], p => p, other);
    const { item } = await writeCatch(clients, "Title", "Body", () => 0.9);
    assert.ok(item && item.fake === 2);
    assert.strictEqual(calls.check, 4, "a draft that fails the plain rules is not sent to the checks");
    console.log("✅ a lopsided draft is rewritten before any check is spent on it");
  }
  {
    const { clients, calls } = fakeClients([draft, draft, draft, draft, draft], other, other);
    assert.deepStrictEqual(await writeCatch(clients, "Title", "Body"), { item: null, unavailable: false }, "a failed round, counted against the article");
    assert.strictEqual(calls.write, 4, "four attempts, then the article goes without a catch");
    console.log("✅ after four failed attempts the article has no catch");
  }
  {
    const client = { messages: { create: async () => { throw new Error("overloaded"); } } } as never;
    assert.deepStrictEqual(await writeCatch({ write: client, check: client }, "Title", "Body"), { item: null, unavailable: true });
    const { clients, calls } = fakeClients([draft, draft], p => p, other);
    assert.deepStrictEqual(await writeCatch({ write: clients.write, check: client }, "Title", "Body"), { item: null, unavailable: true }, "a check that could not be reached is an outage, not a bad draft");
    assert.strictEqual(calls.write, 1, "and no more drafts are spent on it");
    const refusing = fakeClients([draft, draft, draft, draft], () => 0, other);
    assert.deepStrictEqual(await writeCatch(refusing.clients, "Title", "Body"), { item: null, unavailable: false }, "a check that answers with no statement rejects the draft, and the round counts");
    console.log("✅ a model outage means no catch, never an error, and is not counted as a failed round");
  }
  console.log("\n🎉 All catch tests passed!");
}

main().catch(e => { console.error(e); process.exit(1); });
