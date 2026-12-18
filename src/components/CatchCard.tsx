"use client";

import { useEffect, useRef, useState } from "react";

/** What comes back after the tap (GET and POST /api/articles/[id]/catch) */
export interface CatchAnswered {
  picked: number;
  correct: boolean;
  fake: number;
  /** What the made-up statement got wrong; null for catches written before it was asked for */
  reveal: string | null;
  points: number;
}

/**
 * The catch (src/lib/catch.ts): three statements about the article just read, one made up, and
 * the student taps the made-up one. It sits under the article in place of "I'm done reading", so
 * the article is still there to look back at. One tap, then on to the discussion.
 *
 * Nothing here says the tap is recorded or what it is for: it is a quick game with the tutor.
 */
export function CatchCard({ articleId, statements, answered, onAnswered, onContinue }: {
  articleId: string;
  statements: string[];
  answered: CatchAnswered | null;
  onAnswered: (a: CatchAnswered) => void;
  onContinue: () => void;
}) {
  const [sending, setSending] = useState<number | null>(null);
  const card = useRef<HTMLElement>(null);

  // The card opens where "I'm done reading" was, at the bottom edge of the screen, and grows again
  // after the tap: bring all of it onto the screen each time, so nothing has to be found by scrolling
  const tapped = answered !== null;
  useEffect(() => {
    card.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [tapped]);

  async function tap(index: number) {
    if (answered || sending !== null) return;
    setSending(index);
    try {
      const res = await fetch(`/api/articles/${articleId}/catch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ picked: index }),
      });
      const data = await res.json();
      if (data?.answered) onAnswered(data.answered);
      // The tap could not be saved: the catch must never hold a student back from the discussion
      else onContinue();
    } catch {
      onContinue();
    }
  }

  return (
    <section ref={card} aria-label="Catch the made-up one" className="mt-10 pt-7 border-t border-[var(--border)] pb-4 scroll-mb-4 animate-fade-in">
      <h2 className="text-xl font-semibold mb-1.5">Catch the made-up one</h2>
      <p className="text-[15px] text-[var(--quiet-ink)] mb-4">
        Here are three things about this article. I made one of them up. Tap the one I made up.
      </p>
      <div className="flex flex-col gap-2.5">
        {statements.map((text, i) => {
          const isFake = answered?.fake === i;
          const isPicked = answered ? answered.picked === i : sending === i;
          const tone = !answered
            ? isPicked ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface)] active:border-[var(--accent)]"
            : isFake ? "border-[var(--c-good)] bg-[var(--c-good-soft)]"
            : isPicked ? "border-[var(--c-miss)] bg-[var(--c-miss-soft)]"
            : "border-[var(--border)] bg-[var(--surface)] opacity-60";
          return (
            <button
              key={i}
              type="button"
              onClick={() => tap(i)}
              disabled={!!answered || sending !== null}
              aria-pressed={isPicked}
              className={`w-full min-h-11 text-left px-4 py-3 rounded-2xl border text-[16px] leading-snug transition ${tone}`}
            >
              {text}
              {answered && isFake && (
                <span className="block mt-1 text-[13px] font-semibold text-[var(--c-good)]">This is the one I made up.</span>
              )}
              {/* Says what was made up, so a careful reader who missed it sees why, not just that it was (issue #218) */}
              {answered && isFake && answered.reveal && (
                <span className="block mt-1 text-[14px] leading-snug text-[var(--fg)]">{answered.reveal}</span>
              )}
              {/* Said in words too, so the wrong pick is not marked by colour alone */}
              {answered && isPicked && !isFake && (
                <span className="block mt-1 text-[13px] font-semibold text-[var(--c-miss)]">You picked this one. It is true.</span>
              )}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mt-5 flex flex-col items-center gap-3 animate-fade-in" role="status">
          <p className="text-[17px] font-semibold text-center">
            {answered.correct
              ? <>You caught it!{answered.points > 0 && <span className="ml-2 text-[var(--accent)] tabular-nums">+{answered.points}</span>}</>
              : "Good try. That one was true."}
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="min-h-11 px-7 py-3 rounded-full text-[15px] font-semibold bg-[var(--accent)] text-[var(--c-accent-ink)] hover:bg-[var(--accent-hover)] transition"
          >
            Let&apos;s talk about it
          </button>
        </div>
      )}
    </section>
  );
}
