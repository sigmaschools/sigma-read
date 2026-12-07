"use client";

import { useEffect, useRef } from "react";

// A small burst of fireworks inside the finish card when a discussion ends
// (owner, 7 Dec 2026: "subtle little fireworks", as the math warm-up shows;
// the rule is in docs/conversation-design.md, "Finishing an article").
// Three rockets rise near the card's sides (on a phone the third shares a
// side's place), each pops into a ring of small square sparks that drift
// down and fade: about two seconds, once, no sound. The bursts sit beside the
// tick and heading in the middle, and are smaller on a narrow card so they
// still fit there. Motion runs on the clock, not the frame count, so a 120 Hz
// iPad shows the same two seconds. Nothing at all for anyone whose device
// asks for less motion. Clicks pass through.

/** The design tokens the sparks are drawn in: the colours of done work and the focus blue. */
const SPARK_TOKENS = ["--c-good-bar", "--c-focus", "--c-good"];

export function sparkColors(read: (name: string) => string): string[] {
  return SPARK_TOKENS.map((t) => read(t).trim()).filter((c) => c !== "");
}

/** What the fireworks need from the browser, so a test can hand in a fake one. */
export type FireworksWindow = {
  matchMedia?: (query: string) => { matches: boolean };
  devicePixelRatio?: number;
  getComputedStyle: (el: HTMLCanvasElement) => { getPropertyValue: (name: string) => string };
  requestAnimationFrame: (cb: (now: number) => void) => number;
  cancelAnimationFrame: (id: number) => void;
  performance: { now: () => number };
};

/** Plays the burst once on the canvas and returns how to stop it early. */
export function startFireworks(canvas: HTMLCanvasElement, win: FireworksWindow): () => void {
  const none = () => {};
  if (win.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return none;
  const box = canvas.getBoundingClientRect();
  const w = box.width;
  const h = box.height;
  if (w === 0 || h === 0) return none;
  const style = win.getComputedStyle(canvas);
  const colors = sparkColors((n) => style.getPropertyValue(n));
  if (colors.length === 0) return none;
  const ctx = canvas.getContext("2d");
  if (!ctx) return none;
  const dpr = win.devicePixelRatio || 1;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  type Rocket = { x: number; y: number; vy: number; burstAt: number; color: string };
  type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };
  const rockets: Rocket[] = [];
  const sparks: Spark[] = [];
  const size = 3;
  const shots = 3;
  // The heading ("Article finished!", about 165 px) sits in the middle, so
  // each side has half the card less 84 px of heading and an 8 px margin. A
  // burst there takes twice its reach plus its 6 px wobble and 3 px spark on
  // each side. A spark travels at most 1.8 / (1 - 0.96) = 45 px; on a narrow
  // card the bursts shrink so they still fit beside the heading.
  const side = w / 2 - 92;
  const pad = 9;
  const reach = Math.min(45, Math.max(18, side / 2 - pad));
  const scale = reach / 45;
  // Left, right, then one more as far in as still clears the heading.
  const edge = reach + pad;
  const inner = Math.max(edge, side - reach - pad);
  const third = Math.random() < 0.5 ? inner : w - inner;
  const lanes = [edge, w - edge, third];
  // Rocket i leaves at i * 260 ms, launched from the frame clock itself.
  let launched = 0;
  const launch = (i: number) => {
    rockets.push({
      x: lanes[i] + (Math.random() - 0.5) * 12,
      y: h * 0.75,
      vy: -(2.2 + Math.random() * 0.4),
      burstAt: h * (0.32 + Math.random() * 0.1),
      color: colors[i % colors.length],
    });
  };

  const burst = (r: Rocket) => {
    const count = 20;
    for (let k = 0; k < count; k++) {
      const angle = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.2;
      const speed = (1.3 + Math.random() * 0.5) * scale;
      sparks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: k % 3 === 0 ? colors[(colors.indexOf(r.color) + 1) % colors.length] : r.color,
      });
    }
  };

  let frame = 0;
  const started = win.performance.now();
  let last = started;
  const tick = (now: number) => {
    // Steps are tuned for 60 frames a second; scale by the real gap. Motion
    // takes at most three frames' worth in one step, so a stalled device never
    // throws a spark past its reach, while fading keeps real time.
    const f = (now - last) / (1000 / 60);
    const m = Math.min(f, 3);
    last = now;
    const drag = Math.pow(0.96, m);
    while (launched < shots && now - started >= launched * 260) launch(launched++);
    ctx.clearRect(0, 0, w, h);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy * m;
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = r.color;
      ctx.fillRect(r.x - size / 2, r.y, size, size * 2);
      if (r.y <= r.burstAt) {
        burst(r);
        rockets.splice(i, 1);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx * m;
      p.y += p.vy * m;
      p.vx *= drag;
      p.vy = p.vy * drag + 0.035 * m;
      p.life -= 0.016 * f;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life * 0.85;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), size, size);
    }
    ctx.globalAlpha = 1;
    if (launched < shots || rockets.length > 0 || sparks.length > 0) frame = win.requestAnimationFrame(tick);
  };
  frame = win.requestAnimationFrame(tick);
  return () => win.cancelAnimationFrame(frame);
}

export function FinishFireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return startFireworks(ref.current, window as unknown as FireworksWindow);
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-40 w-full pointer-events-none"
    />
  );
}
