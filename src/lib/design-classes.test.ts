import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Pages and components take colours only from the design tokens, so admin pages work in dark and
// a later change to Compass's design reaches every screen. A fixed Tailwind colour slips past that.
const root = new URL("..", import.meta.url).pathname;
const FIXED = /(?<![\w-])(?:[a-z]+:)*(?:bg|text|border|ring|fill|stroke|from|to|via|divide|outline)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?(?![\w-])/g;
// Allowed on purpose: a dimmed overlay behind a modal reads the same over any theme
const ALLOWED = new Set(["bg-black"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(tsx|ts)$/.test(name) && !name.endsWith(".test.ts") ? [p] : [];
  });
}

const found: string[] = [];
for (const f of [...files(join(root, "app")), ...files(join(root, "components")), join(root, "lib", "skills.ts")]) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(FIXED)) {
    const cls = m[0].replace(/^(?:[a-z]+:)+/, "");
    if (!ALLOWED.has(cls)) found.push(`${f.slice(root.length)}: ${m[0]}`);
  }
}
assert.deepEqual(found, [], "fixed Tailwind colours; use var(--c-*) instead");
console.log("design-classes: ok");
