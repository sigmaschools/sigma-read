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

// A fake browser on one clock: frames come every 1000/hz ms, launch timers fire
// when due, and every drawn square is mapped through the canvas transform into
// device pixels, so a missing pixel-density scale shows up as misplaced sparks.
type Opts = { reduceMotion?: boolean; width?: number; height?: number; hz?: number; firstFrameEarlyMs?: number; timersFirst?: boolean; colors?: boolean };
function fakeBrowser(o: Opts = {}) {
  const { reduceMotion = false, width = 560, height = 160, hz = 60, firstFrameEarlyMs = 0, timersFirst = false, colors = true } = o;
  const seen = { getContext: 0, frames: 0, cancelled: [] as number[], timersCleared: 0, rects: [] as { x: number; y: number }[], end: 0 };
  let clock = 0;
  let pending: ((now: number) => void) | null = null;
  const timers: { at: number; cb: () => void; done: boolean }[] = [];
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
    setTimeout: (cb, ms) => {
      timers.push({ at: clock + ms, cb, done: false });
      return timers.length;
    },
    clearTimeout: () => {
      seen.timersCleared++;
    },
    performance: { now: () => clock },
  };
  const fireDue = () => {
    for (const tm of timers) {
      if (!tm.done && tm.at <= clock) {
        tm.done = true;
        tm.cb();
      }
    }
  };
  const runToEnd = () => {
    const step = 1000 / hz;
    let first = true;
    let guard = 0;
    while (pending && guard++ < 5000) {
      clock += step;
      // Unless asked otherwise, the frame runs before any timer due at the same
      // moment, as a browser may paint before even a zero-delay timer fires.
      if (timersFirst) fireDue();
      const cb = pending;
      pending = null;
      // A browser may stamp the first frame a little before the start time.
      cb(first ? clock - step - firstFrameEarlyMs : clock);
      first = false;
      fireDue();
    }
    seen.end = clock;
    return guard;
  };
  return { canvas, win, seen, runToEnd };
}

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
const durations: number[] = [];
for (const hz of [60, 120]) {
  const b = fakeBrowser({ hz });
  startFireworks(b.canvas, b.win);
  assert.equal(b.seen.getContext, 1);
  assert.equal(b.canvas.width, 1120, "the canvas is sized at the screen's pixel density");
  assert.ok(b.runToEnd() < 5000, "the animation stops by itself");
  assert.ok(b.seen.end > 1700 && b.seen.end < 2600, `${hz} Hz: lasts about two seconds (${Math.round(b.seen.end)} ms)`);
  durations.push(b.seen.end);
  assert.ok(b.seen.rects.length > 200, "sparks were drawn");
  const right = Math.max(...b.seen.rects.map((r) => r.x));
  assert.ok(right > 1120 * 0.75, "sparks reach the right side of the canvas, not only its top-left quarter");
  for (const r of b.seen.rects) {
    assert.ok(r.x >= 0 && r.x <= 1120 && r.y >= 0 && r.y <= 320, `spark inside the canvas (${r.x}, ${r.y})`);
  }
}
assert.ok(Math.abs(durations[0] - durations[1]) < 150, `60 Hz and 120 Hz run about as long (${durations.map(Math.round)})`);
console.log("✅ fireworks play once, at any frame rate, inside the canvas");

// A first frame stamped before the start never runs the animation backwards.
{
  const b = fakeBrowser({ firstFrameEarlyMs: 30, timersFirst: true });
  startFireworks(b.canvas, b.win);
  b.runToEnd();
  // Rockets start three quarters down (120 px, 240 device px) and only rise until they burst.
  const firstRocket = b.seen.rects[1];
  assert.ok(firstRocket.y <= (120 + 6) * 2, `the first rocket did not move down (${firstRocket.y})`);
}
console.log("✅ fireworks survive an early first frame");

// Stopping early (the card closes mid-burst) cancels the next frame and every launch timer.
{
  const b = fakeBrowser();
  const stop = startFireworks(b.canvas, b.win);
  stop();
  assert.deepEqual(b.seen.cancelled, [1]);
  assert.equal(b.seen.timersCleared, 3);
}
console.log("✅ fireworks stop when the card goes away");

// At every card width from a small phone to the iPad, no spark crosses the
// heading ("Article finished!" is 165 px wide in the middle).
for (let width = 296; width <= 560; width += 8) {
  for (let run = 0; run < 20; run++) {
    const b = fakeBrowser({ width });
    startFireworks(b.canvas, b.win);
    b.runToEnd();
    const left = (width / 2 - 83) * 2;
    const right = (width / 2 + 83) * 2;
    const crossing = b.seen.rects.filter((r) => r.x > left && r.x < right);
    assert.equal(crossing.length, 0, `no spark crosses the heading on a ${width} px card`);
  }
}
console.log("✅ fireworks keep clear of the heading at every card width");

// The finish card: colour-coded rating buttons and plain feedback text under a green heading (owner, 7 Dec 2026).
const page = readFileSync(join(__dirname, "..", "app", "student", "conversation", "[id]", "page.tsx"), "utf8");
for (const t of ["--c-good", "--c-focus", "--c-warn", "--c-miss"]) {
  assert.match(page, new RegExp(`bg-\\[var\\(${t}\\)\\]`), `a rating button wears ${t}`);
}
assert.doesNotMatch(page, /green-soft/, "the feedback sits on the card, not on a green panel");
assert.match(page, /^\s*<FinishFireworks \/>\s*$/m, "the card plays the fireworks");
assert.match(page, /aria-labelledby="finish-title"[\s\S]*<h2 id="finish-title"[^>]*>Article finished!<\/h2>/);
console.log("✅ finish card: coloured ratings, plain feedback, fireworks");
