import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sparkColors } from "./FinishFireworks";

const tokens = readFileSync(join(__dirname, "..", "design", "tokens.css"), "utf8");
const source = readFileSync(join(__dirname, "FinishFireworks.tsx"), "utf8");

// The sparks come only from design tokens, and every one of them is defined.
const names = [...source.matchAll(/"(--c-[a-z-]+)"/g)].map((m) => m[1]);
assert.ok(names.length >= 3, "the fireworks name their token colours");
for (const n of names) {
  assert.match(tokens, new RegExp(`${n}:`), `${n} is defined in src/design/tokens.css`);
}
console.log("✅ fireworks colours are design tokens");

// A token the page does not define is left out, so a spark is never drawn in no colour.
const defined: Record<string, string> = { "--c-good-bar": " #22c55e", "--c-focus": "#2563eb" };
assert.deepEqual(sparkColors((n) => defined[n] ?? ""), ["#22c55e", "#2563eb"]);
console.log("✅ fireworks skip undefined colours");

// Nothing moves for a student whose device asks for less motion.
assert.match(source, /prefers-reduced-motion: reduce/);
console.log("✅ fireworks respect reduced motion");

// The finish card: colour-coded rating buttons and plain feedback text under a green heading (owner, 7 Dec 2026).
const page = readFileSync(join(__dirname, "..", "app", "student", "conversation", "[id]", "page.tsx"), "utf8");
for (const t of ["--c-good", "--c-focus", "--c-warn", "--c-miss"]) {
  assert.match(page, new RegExp(`bg-\\[var\\(${t}\\)\\]`), `a rating button wears ${t}`);
}
assert.doesNotMatch(page, /green-soft/, "the feedback sits on the card, not on a green panel");
assert.match(page, /<FinishFireworks \/>/);
console.log("✅ finish card: coloured ratings, plain feedback, fireworks");
