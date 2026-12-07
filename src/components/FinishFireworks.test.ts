import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sparkColors, startFireworks, type FireworksWindow } from "./FinishFireworks";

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

// A fake browser that counts what the fireworks ask of it and lets the test run its frames.
function fakeBrowser(reduceMotion: boolean, width = 560) {
  const seen = { getContext: 0, frames: 0, cancelled: [] as number[], timersCleared: 0, rects: [] as { x: number; y: number }[] };
  let pending: ((now: number) => void) | null = null;
  const timeouts: (() => void)[] = [];
  const ctx = {
    setTransform() {},
    clearRect() {},
    fillRect(x: number, y: number) {
      seen.rects.push({ x, y });
    },
    globalAlpha: 1,
    fillStyle: "",
  };
  const canvas = {
    width: 0,
    height: 0,
    getBoundingClientRect: () => ({ width, height: 160 }),
    getContext: () => {
      seen.getContext++;
      return ctx;
    },
  } as unknown as HTMLCanvasElement;
  const win: FireworksWindow = {
    matchMedia: (q) => ({ matches: reduceMotion && q === "(prefers-reduced-motion: reduce)" }),
    devicePixelRatio: 2,
    getComputedStyle: () => ({ getPropertyValue: (n: string) => (n === "--c-good-bar" ? "#22c55e" : n === "--c-focus" ? "#2563eb" : "") }),
    requestAnimationFrame: (cb) => {
      seen.frames++;
      pending = cb;
      return seen.frames;
    },
    cancelAnimationFrame: (id) => {
      seen.cancelled.push(id);
    },
    setTimeout: (cb) => {
      timeouts.push(cb);
      return timeouts.length;
    },
    clearTimeout: () => {
      seen.timersCleared++;
    },
    performance: { now: () => 0 },
  };
  // Launch every rocket, then run frames at 60 a second until the animation stops asking.
  const runToEnd = () => {
    timeouts.forEach((t) => t());
    let now = 0;
    let guard = 0;
    while (pending && guard++ < 1000) {
      const cb = pending;
      pending = null;
      now += 1000 / 60;
      cb(now);
    }
    return { now, guard };
  };
  return { canvas, win, seen, runToEnd };
}

// Nothing moves, and nothing is drawn, for a student whose device asks for less motion.
{
  const b = fakeBrowser(true);
  const stop = startFireworks(b.canvas, b.win);
  stop();
  assert.equal(b.seen.getContext, 0, "reduced motion: the canvas is never drawn on");
  assert.equal(b.seen.frames, 0, "reduced motion: no frame is scheduled");
}
console.log("✅ fireworks respect reduced motion");

// Otherwise they play once, end on their own in about two seconds, and draw within the canvas.
{
  const b = fakeBrowser(false);
  startFireworks(b.canvas, b.win);
  assert.equal(b.seen.getContext, 1);
  assert.equal(b.seen.frames, 1, "one frame is scheduled at the start");
  assert.equal(b.canvas.width, 1120, "the canvas is drawn at the screen's pixel density");
  const { now, guard } = b.runToEnd();
  assert.ok(guard < 1000, "the animation stops by itself");
  assert.ok(now > 1200 && now < 3000, `it lasts about two seconds (${Math.round(now)} ms)`);
  assert.ok(b.seen.rects.length > 100, "sparks were drawn");
  for (const r of b.seen.rects) {
    assert.ok(r.y >= 0 && r.y <= 160, "sparks stay inside the canvas's height");
  }
}
console.log("✅ fireworks play once and end");

// Stopping early (the card closes mid-burst) cancels the next frame and every launch timer.
{
  const b = fakeBrowser(false);
  const stop = startFireworks(b.canvas, b.win);
  stop();
  assert.deepEqual(b.seen.cancelled, [1]);
  assert.equal(b.seen.timersCleared, 3);
}
console.log("✅ fireworks stop when the card goes away");

// On a phone-width card the sparks keep clear of the middle, where the tick and the heading are.
{
  const b = fakeBrowser(false, 369);
  startFireworks(b.canvas, b.win);
  b.runToEnd();
  const middle = b.seen.rects.filter((r) => r.x > 105 && r.x < 264);
  assert.equal(middle.length, 0, "no spark crosses the heading on a 369 px card");
}
console.log("✅ fireworks keep clear of the heading on a phone");

// The finish card: colour-coded rating buttons and plain feedback text under a green heading (owner, 7 Dec 2026).
const page = readFileSync(join(__dirname, "..", "app", "student", "conversation", "[id]", "page.tsx"), "utf8");
for (const t of ["--c-good", "--c-focus", "--c-warn", "--c-miss"]) {
  assert.match(page, new RegExp(`bg-\\[var\\(${t}\\)\\]`), `a rating button wears ${t}`);
}
assert.doesNotMatch(page, /green-soft/, "the feedback sits on the card, not on a green panel");
assert.match(page, /^\s*<FinishFireworks \/>\s*$/m, "the card plays the fireworks");
assert.match(page, /aria-labelledby="finish-title"[\s\S]*<h2 id="finish-title"[^>]*>Article finished!<\/h2>/);
console.log("✅ finish card: coloured ratings, plain feedback, fireworks");
