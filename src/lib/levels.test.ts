/**
 * Reading levels have a floor and no top (src/lib/levels.ts).
 * Run with: npx tsx src/lib/levels.test.ts
 */
import assert from "node:assert/strict";
import { lexileForLevel, wordingLevel, guideAt, levelChoices } from "./levels";

assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(lexileForLevel), [450, 600, 750, 900, 1050, 1200, 1350, 1500]);
assert.equal(lexileForLevel(0), 450, "level 1 is the floor");
assert.equal(lexileForLevel(Number.NaN), 450);
console.log("✅ each level is 150L above the last, from 450L, with no top");

assert.deepEqual([1, 3, 6, 7, 12].map(wordingLevel), [1, 3, 6, 6, 6]);
const table = { 1: { lexile: "~400-500", grade: "2-3" }, 6: { lexile: "~1150+", grade: "8+" } };
assert.deepEqual(guideAt(table, 6), { lexile: "~1150+", grade: "8+" });
assert.deepEqual(guideAt(table, 7), { lexile: "~1300-1400", grade: "8+" }, "above 6: level 6's guidance, its own Lexile band");
assert.deepEqual(guideAt(table, 1), table[1]);
console.log("✅ above level 6 the level 6 wording is used, with the level's own Lexile band");

assert.deepEqual(levelChoices(null), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
assert.equal(levelChoices(12).at(-1), 14, "a student above 10 can still be moved up from the admin page");
assert.equal(levelChoices(19).at(-1), 20, "never past what the update API accepts");
console.log("✅ admins can pick levels past 6");
