import assert from "node:assert/strict";
import { levelToLexile, buildLevelReport, buildComprehensionReport, reportJson } from "./compass-report";
import { SHARED_SKILL_IDS, GRAPH_SKILL_IDS_AT_LEVEL, CCSS_TEXT_MEASURES, GRAPH_SKILL_GRADE, LEVELS_NAMING_NONE } from "./report-schema";

assert.deepEqual([1, 2, 3, 4, 5, 6].map(levelToLexile), [450, 600, 750, 900, 1050, 1200]);
assert.equal(levelToLexile(0), 450);
assert.equal(levelToLexile(7), 1350, "no top level: 150L more each level");
assert.equal(levelToLexile(9), 1650);
console.log("✅ levels map to Lexile band midpoints");

const created = new Date("2026-10-01T15:00:00Z");

// No changes: current level since the student was created, empty history
const fresh = buildLevelReport({ currentLevel: 3, firstSetAt: created, changes: [] });
assert.equal(fresh.kind, "level");
assert.equal(fresh.value, 750);
assert.equal(fresh.setAt, "2026-10-01T15:00:00.000Z");
assert.deepEqual(fresh.history, []);
console.log("✅ no history: empty list, setAt is the first time");

// Two changes, given out of order: history is oldest first and excludes the current level
const moved = buildLevelReport({
  currentLevel: 3,
  firstSetAt: created,
  changes: [
    { fromLevel: 4, toLevel: 3, changedAt: new Date("2026-10-20T10:00:00Z") },
    { fromLevel: 3, toLevel: 4, changedAt: new Date("2026-10-10T10:00:00Z") },
  ],
});
assert.equal(moved.value, 750);
assert.equal(moved.setAt, "2026-10-20T10:00:00.000Z");
assert.deepEqual(moved.history, [
  { value: 750, setAt: "2026-10-01T15:00:00.000Z" },
  { value: 900, setAt: "2026-10-10T10:00:00.000Z" },
]);
console.log("✅ history oldest first, current level left out");

// Field names are what Compass parses
assert.deepEqual(Object.keys(moved).sort(), ["appVersion", "history", "kind", "setAt", "value"]);

const report = buildComprehensionReport({
  articleTitle: "The Seawall",
  articleText: "One two  three\nfour",
  articleLevel: 4,
  score: 82,
  skills: { main_idea: "shown", inference: "partly", text_structure: "not_tested", connection: "shown" },
  selfAssessment: null,
  finishedAt: new Date("2026-11-03T12:00:00Z"),
  levelBefore: 3,
  levelAfter: 3,
  currentLevel: 4,
});
assert.equal(report.kind, "comprehension");
assert.equal(report.words, 4);
assert.equal(report.articleLexile, 900);
assert.equal(report.levelBefore, 750);
assert.equal(report.levelAfter, 750);
assert.equal(report.finishedAt, "2026-11-03T12:00:00.000Z");
for (const k of ["article", "words", "overall", "skills", "selfRating", "finishedAt", "articleLexile", "levelBefore", "levelAfter"]) {
  assert.ok(k in report, `comprehension report has ${k}`);
}
console.log("✅ comprehension report carries the 0.1 fields and the level fields");

// Contract 1.20: each rating also goes under its shared reading skill id; the app's own keys stay
assert.deepEqual(report.skills, {
  main_idea: "shown", inference: "partly", text_structure: "not_tested", connection: "shown",
  "reading.informational-key-ideas.main-idea": "shown",
  "reading.informational-key-ideas.inference": "partly",
  "reading.informational-craft.text-structure": "not_tested",
  "reading.informational-craft.describe-the-overall-structure": "not_tested",
});
const odd = buildComprehensionReport({
  articleTitle: "x", articleText: "", articleLevel: 2, score: 50, skills: { main_idea: "great", made_up: "shown" }, selfAssessment: null,
  finishedAt: null, levelBefore: null, levelAfter: null, currentLevel: 2,
});
assert.deepEqual(odd.skills, { main_idea: "great", made_up: "shown" }, "unknown skills and ratings get no shared id");
// Every id exactly as Compass lists it (compass-lab server/learnerrecord/skills.go); Compass ignores an id it doesn't know
assert.deepEqual(SHARED_SKILL_IDS, {
  main_idea: "reading.informational-key-ideas.main-idea",
  key_details: "reading.informational-key-ideas.key-details",
  inference: "reading.informational-key-ideas.inference",
  vocabulary: "reading.vocabulary.context-clues",
  text_structure: "reading.informational-craft.text-structure",
  author_purpose: "reading.informational-craft.author-purpose",
  text_evidence: "reading.informational-craft.evidence",
  connection: null,
});
console.log("✅ ratings go under the shared reading skill ids");

// Contract 1.40: a discussion of an article also rates the graph skill a rated skill shows, at
// the grade of the article's text, only where the rating asks what the graph skill asks
{
  const all = { main_idea: "shown", key_details: "shown", inference: "shown", vocabulary: "shown", text_structure: "partly", author_purpose: "not_shown", text_evidence: "shown", connection: "shown" };
  let finishedAt: Date | null = new Date("2026-12-01T15:00:00Z");
  const at = (articleLevel: number, skills: Record<string, string> = all) => buildComprehensionReport({
    articleTitle: "x", articleText: "", articleLevel, score: 80, skills,
    selfAssessment: null, finishedAt, levelBefore: null, levelAfter: null, currentLevel: articleLevel,
  }).skills;
  const graphKeys = (r: Record<string, string>) => Object.fromEntries(Object.entries(r).filter(([k]) => k.startsWith("reading.") && !Object.values(SHARED_SKILL_IDS).includes(k)));
  assert.deepEqual(graphKeys(at(3)), {
    "reading.informational-craft.connections-between-sentences-and-paragraphs": "partly",
    "reading.informational-craft.purpose-and-message-grade-3": "not_shown",
  });
  assert.deepEqual(graphKeys(at(3, { text_structure: "great" })), {}, "an unknown rating names no graph skill");
  // Above level 6 (no top level) the text is above grade 8's measure, like level 6: no graph skill, but the shared ids still go
  for (const level of [7, 12]) {
    assert.deepEqual(graphKeys(at(level)), {}, `level ${level} names no graph skill`);
    assert.equal(at(level)[SHARED_SKILL_IDS.main_idea], "shown", `level ${level} keeps the shared skill ids`);
  }
  // Level 2 (600L) is grade 2 text, and grade 2's skills ask what the ratings ask
  assert.deepEqual(graphKeys(at(2)), {
    "reading.informational-craft.order-and-cause-effect-patterns": "partly",
    "reading.informational-craft.main-purpose-of-a-text": "not_shown",
  });
  // Level 4 (900L) is grade 4 text; level 5 (1050L) is grade 6 text, whose structure skill is one part's fit
  assert.deepEqual(graphKeys(at(4)), {
    "reading.informational-craft.describe-the-overall-structure": "partly",
    "reading.informational-craft.purpose-and-message": "not_shown",
  });
  assert.deepEqual(graphKeys(at(5)), { "reading.informational-craft.author-point-of-view-and-purpose": "not_shown" });
  // Level 1 may be below grade 2 and level 6 is above grade 8: none
  for (const level of [1, 6]) assert.deepEqual(graphKeys(at(level)), {}, `level ${level}`);
  // Every level 1 to 6, each of the two ratings: either it names a skill of the lowest grade whose CCSS
  // text measure holds the level's Lexile measure, or it is listed as naming none on purpose
  for (let level = 1; level <= 6; level++) {
    const lexile = levelToLexile(level);
    const grade = Object.entries(CCSS_TEXT_MEASURES).find(([, [lo, hi]]) => lexile >= lo && lexile <= hi)?.[0];
    for (const skill of ["text_structure", "author_purpose"] as const) {
      const id = GRAPH_SKILL_IDS_AT_LEVEL[level]?.[skill];
      const none = (LEVELS_NAMING_NONE[level] ?? []).includes(skill);
      assert.ok(Boolean(id) !== none, `level ${level} ${skill}: names a skill or is listed as none, not both`);
      if (id) assert.equal(GRAPH_SKILL_GRADE[id], Number(grade), `level ${level} (${lexile}L): ${id}`);
    }
  }
  // No other rating names a graph skill at any level
  for (const ids of Object.values(GRAPH_SKILL_IDS_AT_LEVEL)) {
    for (const skill of Object.keys(ids)) assert.ok(["text_structure", "author_purpose"].includes(skill), skill);
  }
  const area = (id: string) => id.split(".").slice(0, 2).join(".");
  for (const [level, ids] of Object.entries(GRAPH_SKILL_IDS_AT_LEVEL)) {
    for (const [skill, id] of Object.entries(ids)) {
      // No graph id is a shared id
      assert.ok(!Object.values(SHARED_SKILL_IDS).includes(id), id);
      // A skill's graph id is in the same reading area as its shared id
      const shared = SHARED_SKILL_IDS[skill as keyof typeof SHARED_SKILL_IDS];
      assert.ok(shared && area(id) === area(shared), `level ${level} ${skill}: ${id} vs ${shared}`);
    }
  }
  // "not_tested" goes through as it is: Compass counts only shown, partly and not_shown (contract 1.40)
  assert.equal(at(3, { author_purpose: "not_tested" })["reading.informational-craft.purpose-and-message-grade-3"], "not_tested");
  // Without the time it finished (an older discussion), Compass would date it by when it sees it: no graph skill
  finishedAt = null;
  assert.deepEqual(graphKeys(at(3)), {}, "no finishedAt");
  console.log("✅ a discussion rates the graph skills of its text's grade, at every level");
}

// Older reports without stored levels: before = after = current level
const old = buildComprehensionReport({
  articleTitle: "x", articleText: "", articleLevel: 2, score: 50, skills: null, selfAssessment: "lost",
  finishedAt: null, levelBefore: null, levelAfter: null, currentLevel: 2,
});
assert.equal(old.levelBefore, 600);
assert.equal(old.levelAfter, 600);
assert.deepEqual(old.skills, {});
console.log("✅ older reports fall back to the current level");

assert.equal(reportJson({ article: "</script><b>" }), '{"article":"\\u003c/script>\\u003cb>"}');
assert.deepEqual(JSON.parse(reportJson({ article: "</script>" })), { article: "</script>" });
console.log("✅ report JSON can't close its script tag");
