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

const realRandom = Math.random;

// Every run draws from the same seeded random numbers, so two runs differ only
// in what the test changes.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fake browser on one clock: frames come every 1000/hz ms (with an optional
// stall), and every drawn square is mapped through the canvas transform into
// device pixels, so a missing pixel-density scale shows up as misplaced sparks.
type Opts = { reduceMotion?: boolean; width?: number; height?: number; hz?: number; stallAtMs?: number; stallMs?: number; colors?: boolean; seed?: number };
function fakeBrowser(o: Opts = {}) {
  const { reduceMotion = false, width = 560, height = 160, hz = 60, stallAtMs, stallMs = 400, colors = true, seed = 1 } = o;
  Math.random = seeded(seed);
  const seen = { getContext: 0, frames: 0, cancelled: [] as number[], rects: [] as { x: number; y: number }[], end: 0 };
  let clock = 0;
  let pending: ((now: number) => void) | null = null;
  let t = { a: 1, d: 1, e: 0, f: 0 };
  const ctx = {
    setTransform(a: number, _b: number, _c: number, d: number, e: number, f: number) {
      t = { a, d, e, f };
    },
    clearRect() {},
    fillRect(x: number, y: number, rw: number, rh: number) {
      // Both corners, in device pixels.
      seen.rects.push({ x: t.a * x + t.e, y: t.d * y + t.f });
      seen.rects.push({ x: t.a * (x + rw) + t.e, y: t.d * (y + rh) + t.f });
    },
    globalAlpha: 1,
    fillStyle: "",
  };
  const canvas = {
    width: 0,
    height: 0,
    getBoundingClientRect: () => ({ width, height }),
    getContext: () => {
      seen.getContext++;
      return ctx;
    },
  } as unknown as HTMLCanvasElement;
  const win: FireworksWindow = {
    matchMedia: (q) => ({ matches: reduceMotion && q === "(prefers-reduced-motion: reduce)" }),
    devicePixelRatio: 2,
    getComputedStyle: () => ({ getPropertyValue: (n: string) => (!colors ? "" : n === "--c-good-bar" ? "#22c55e" : n === "--c-focus" ? "#2563eb" : "") }),
    requestAnimationFrame: (cb) => {
      seen.frames++;
      pending = cb;
      return seen.frames;
    },
    cancelAnimationFrame: (id) => {
      seen.cancelled.push(id);
    },
    performance: { now: () => clock },
  };
  // Run frames until the animation stops asking, or until `untilMs`.
  const run = (untilMs = Infinity) => {
    const step = 1000 / hz;
    let stalled = false;
    let guard = 0;
    while (pending && clock < untilMs && guard++ < 5000) {
      clock += step;
      if (stallAtMs !== undefined && !stalled && clock >= stallAtMs) {
        stalled = true;
        clock += stallMs;
      }
      const cb = pending;
      pending = null;
      cb(clock);
    }
    seen.end = clock;
    return guard;
  };
  return { canvas, win, seen, run };
}

const spread = (rects: { x: number }[]) => Math.max(...rects.map((r) => r.x)) - Math.min(...rects.map((r) => r.x));

// Nothing moves, and nothing is drawn, for a student whose device asks for less motion.
{
  const b = fakeBrowser({ reduceMotion: true });
  const stop = startFireworks(b.canvas, b.win);
  stop();
  assert.equal(b.seen.getContext, 0, "reduced motion: the canvas is never drawn on");
  assert.equal(b.seen.frames, 0, "reduced motion: no frame is scheduled");
}
console.log("✅ fireworks respect reduced motion");

// A card with no size yet, or a page without the colours, draws nothing rather than something wrong.
for (const o of [{ width: 0 }, { colors: false }]) {
  const b = fakeBrowser(o);
  startFireworks(b.canvas, b.win);
  assert.equal(b.seen.frames, 0, `nothing scheduled for ${JSON.stringify(o)}`);
}
console.log("✅ fireworks skip a card with no size or no colours");

// They play once, end on their own in about two seconds whatever the screen's
// frame rate, and every spark lands inside the canvas in device pixels.
const runs: { end: number; spread: number }[] = [];
for (const hz of [60, 120]) {
  const b = fakeBrowser({ hz });
  startFireworks(b.canvas, b.win);
  assert.equal(b.seen.getContext, 1);
  assert.equal(b.canvas.width, 1120, "the canvas is sized at the screen's pixel density");
  assert.ok(b.run() < 5000, "the animation stops by itself");
  assert.ok(b.seen.end > 1700 && b.seen.end < 2600, `${hz} Hz: lasts about two seconds (${Math.round(b.seen.end)} ms)`);
  assert.ok(b.seen.rects.length > 200, "sparks were drawn");
  const right = Math.max(...b.seen.rects.map((r) => r.x));
  assert.ok(right > 1120 * 0.75, "sparks reach the right side of the canvas, not only its top-left quarter");
  for (const r of b.seen.rects) {
    assert.ok(r.x >= 0 && r.x <= 1120 && r.y >= 0 && r.y <= 320, `spark inside the canvas (${r.x}, ${r.y})`);
  }
  runs.push({ end: b.seen.end, spread: spread(b.seen.rects) });
}
// Same random numbers, so the two runs differ only by frame rate.
assert.ok(Math.abs(runs[0].end - runs[1].end) < 60, `60 Hz and 120 Hz run as long (${runs.map((r) => Math.round(r.end))})`);
assert.ok(Math.abs(runs[0].spread - runs[1].spread) < 12, `60 Hz and 120 Hz bursts are the same size (${runs.map((r) => Math.round(r.spread))})`);
console.log("✅ fireworks play once, at any frame rate, inside the canvas");

// Closing the card mid-burst cancels the frame that was coming, and nothing more is drawn.
{
  const b = fakeBrowser();
  const stop = startFireworks(b.canvas, b.win);
  b.run(900);
  const framesSoFar = b.seen.frames;
  stop();
  assert.deepEqual(b.seen.cancelled, [framesSoFar], "the latest frame is the one cancelled");
}
console.log("✅ fireworks stop when the card goes away");

// At every card width from a small phone to the iPad, no spark crosses the
// heading ("Article finished!" is 165 px wide in the middle), even when the
// device stalls for up to 1.5 s just after a burst.
for (let width = 296; width <= 560; width += 8) {
  for (let seed = 1; seed <= 12; seed++) {
    for (const [stallAtMs, stallMs] of [[undefined, 0], [450, 400], [700, 800], [950, 1500]]) {
      const b = fakeBrowser({ width, seed, stallAtMs, stallMs });
      startFireworks(b.canvas, b.win);
      b.run();
      const left = (width / 2 - 83) * 2;
      const right = (width / 2 + 83) * 2;
      const crossing = b.seen.rects.filter((r) => r.x > left && r.x < right);
      assert.equal(crossing.length, 0, `no spark crosses the heading on a ${width} px card (seed ${seed}, stall ${stallMs} ms at ${stallAtMs})`);
    }
  }
}
console.log("✅ fireworks keep clear of the heading at every card width");
Math.random = realRandom;

// The finish card: colour-coded rating buttons and plain feedback text under a green heading (owner, 7 Dec 2026).
const page = readFileSync(join(__dirname, "..", "app", "student", "conversation", "[id]", "page.tsx"), "utf8");
for (const t of ["--c-good", "--c-focus", "--c-warn", "--c-miss"]) {
  assert.match(page, new RegExp(`bg-\\[var\\(${t}\\)\\]`), `a rating button wears ${t}`);
}
assert.doesNotMatch(page, /green-soft/, "the feedback sits on the card, not on a green panel");
assert.match(page, /^\s*<FinishFireworks \/>\s*$/m, "the card plays the fireworks");
assert.match(page, /aria-labelledby="finish-title"[\s\S]*<h2 id="finish-title"[^>]*>Article finished!<\/h2>/);
console.log("✅ finish card: coloured ratings, plain feedback, fireworks");
