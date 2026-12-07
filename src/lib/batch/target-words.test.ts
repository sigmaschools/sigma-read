import assert from "node:assert/strict";
import { appearsIn, keepTargetWordsLine, storedTargetWords, targetWordsIn, targetWordsLine, wantsTargetWords } from "./target-words";
import { adaptPrompt, knowledgePrompt, parseRewrite, revisePrompt, rewritePrompt, type SourcedTopic } from "./article-writer";

{
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(wantsTargetWords), [false, false, true, true, true, true, false]);
  assert.equal(targetWordsLine(2), "", "no words to work out below Level 3");
  assert.match(targetWordsLine(4), /WORDS TO WORK OUT/);
  assert.match(targetWordsLine(4), /Don't define them/);
  console.log("✅ target words only at Levels 3 to 6");
}

{
  const text = "Water was scarce that summer. The crew gradually abandoned the camp, reluctantly.";
  assert.ok(appearsIn(text, "scarce"));
  assert.ok(appearsIn(text, "gradual"), "gradual matches gradually");
  assert.ok(appearsIn(text, "abandon"), "abandon matches abandoned");
  assert.ok(appearsIn(text, "Reluctant"), "case doesn't matter");
  assert.ok(!appearsIn(text, "camper"));
  assert.ok(!appearsIn(text, "car"), "never inside another word");
  assert.ok(!appearsIn(text, "  "));
  assert.ok(appearsIn("They were scarcely seen.", "scarce"));
  assert.ok(appearsIn("Supplies dwindled.", "dwindle"), "a final e may drop");
  console.log("✅ appearsIn finds a word and its simple forms");
}

{
  const text = "Water was scarce. The crew abandoned the camp. Nobody was reluctant.";
  assert.deepEqual(targetWordsIn(["scarce", "abandon", "reluctant"], text), ["scarce", "abandon", "reluctant"]);
  assert.deepEqual(targetWordsIn(["scarce", "nonexistent"], text), ["scarce"], "words not in the text are dropped");
  assert.deepEqual(targetWordsIn(["scarce", "Scarce", " \"abandon.\" "], text), ["scarce", "abandon"], "trimmed, no repeats");
  assert.deepEqual(targetWordsIn(["scarce", "abandon", "reluctant", "water"], text).length, 3, "at most three");
  assert.deepEqual(targetWordsIn(["a whole long phrase here"], text), []);
  assert.deepEqual(targetWordsIn("scarce", text), [], "not a list");
  assert.deepEqual(targetWordsIn([3, null, "scarce"], text), ["scarce"]);
  assert.equal(storedTargetWords([]), null);
  assert.equal(storedTargetWords(null), null);
  assert.equal(storedTargetWords(["scarce"]), '["scarce"]');
  console.log("✅ targetWordsIn keeps only the words really in the text");
}

{
  const topic: SourcedTopic = { query: "volcanoes", type: "interest", sourceUrl: "https://example.org", sourceText: "Lava." };
  assert.match(rewritePrompt(topic), /WORDS TO WORK OUT/, "the base article (Level 4) gets words to work out");
  assert.match(knowledgePrompt({ ...topic, sourceUrl: null }), /WORDS TO WORK OUT/);
  assert.match(rewritePrompt(topic), /"target_words":/);

  const raw = `[ARTICLE]\n{"title":"T","body":"Fresh water was scarce, so the crew abandoned the camp.","target_words":["scarce","abandon","invented"]}`;
  assert.deepEqual(parseRewrite(raw, topic)?.targetWords, ["scarce", "abandon"]);
  assert.deepEqual(parseRewrite(`{"title":"T","body":"B"}`, topic)?.targetWords, []);

  assert.match(adaptPrompt("T", "Body.", 3, undefined, ["scarce"]), /Keep these words, and keep them undefined.*"scarce"/);
  assert.match(adaptPrompt("T", "Body.", 6, undefined, ["scarce", "abandon"]), /"scarce", "abandon"/);
  assert.doesNotMatch(adaptPrompt("T", "Body.", 2, undefined, ["scarce"]), /Keep these words/, "Levels 1 and 2 may explain them");
  assert.doesNotMatch(adaptPrompt("T", "Body.", 5), /Keep these words/, "no words: the prompt is as before");
  assert.match(revisePrompt("T", "Body.", ["Shorten."], undefined, ["scarce"]), /Keep these words, still undefined.*"scarce"/);
  assert.doesNotMatch(revisePrompt("T", "Body.", ["Shorten."]), /Keep these words/);
  assert.equal(keepTargetWordsLine([], 4), "");
  console.log("✅ writer prompts ask for the words, adaptations and rewrites keep them");
}
