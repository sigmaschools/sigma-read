"use client";

import { useEffect, useRef } from "react";

// A small burst of fireworks inside the finish card when a discussion ends
// (owner, 7 Dec 2026: "subtle little fireworks", as the math warm-up shows).
// Three rockets rise beside the heading, each pops into a ring of small square
// sparks that drift down and fade: about two seconds, once, no sound. The
// bursts stay clear of the tick and the heading, and inside the card's top.
// Motion runs on the clock, not the frame count, so a 120 Hz iPad shows the
// same two seconds. Nothing at all for anyone whose device asks for less
// motion. Clicks pass through.

/** The design tokens the sparks are drawn in, read from the page. */
const SPARK_TOKENS = ["--c-good-bar", "--c-focus", "--c-sub-reading", "--c-sub-social", "--c-miss"];

export function sparkColors(read: (name: string) => string): string[] {
  return SPARK_TOKENS.map((t) => read(t).trim()).filter((c) => c !== "");
}

export function FinishFireworks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const box = canvas.getBoundingClientRect();
    const w = box.width;
    const h = box.height;
    if (w === 0 || h === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const style = getComputedStyle(canvas);
    const colors = sparkColors((n) => style.getPropertyValue(n));
    if (colors.length === 0) return;

    type Rocket = { x: number; y: number; vy: number; burstAt: number; color: string };
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const size = 3;
    const shots = 3;
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Left, right, then left or right again: the middle holds the tick and heading.
    const lanes = [0.14, 0.86, Math.random() < 0.5 ? 0.28 : 0.72];
    for (let i = 0; i < shots; i++) {
      timers.push(
        setTimeout(() => {
          rockets.push({
            x: w * (lanes[i] + (Math.random() - 0.5) * 0.04),
            y: h * 0.75,
            vy: -(2.2 + Math.random() * 0.4),
            burstAt: h * (0.32 + Math.random() * 0.1),
            color: colors[i % colors.length],
          });
        }, i * 260),
      );
    }

    const burst = (r: Rocket) => {
      const count = 20;
      for (let k = 0; k < count; k++) {
        const angle = (Math.PI * 2 * k) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.3 + Math.random() * 0.5;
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
    const started = performance.now();
    let last = started;
    const tick = (now: number) => {
      // Steps are tuned for 60 frames a second; scale by the real gap, capped
      // so a stalled tab does not jump the sparks across the card.
      const f = Math.min((now - last) / (1000 / 60), 3);
      last = now;
      const drag = Math.pow(0.96, f);
      ctx.clearRect(0, 0, w, h);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * f;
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
        p.x += p.vx * f;
        p.y += p.vy * f;
        p.vx *= drag;
        p.vy = p.vy * drag + 0.035 * f;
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
      const launching = now - started < shots * 260;
      if (launching || rockets.length > 0 || sparks.length > 0) {
        frame = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-testid="finish-fireworks"
      className="absolute inset-x-0 top-0 h-40 w-full pointer-events-none"
    />
  );
}
