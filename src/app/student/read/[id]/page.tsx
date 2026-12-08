"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArticleBody } from "@/components/ArticleBody";
import { CatchCard, type CatchAnswered } from "@/components/CatchCard";

interface Article {
  id: number;
  title: string;
  topic: string;
  bodyText: string;
  sources: string[];
  estimatedReadTime: number;
  read: boolean;
  liked: boolean | null;
  preReadingPrompt: string | null;
  readingLevel: number;
}

export default function ReaderPage() {
  const { id } = useParams();
  const router = useRouter();
  const [article, setArticle] = useState<Article | null>(null);
  const [fontSize, setFontSize] = useState(19);
  const [liked, setLiked] = useState<boolean | null>(null);
  const [definition, setDefinition] = useState<{ word: string; text: string } | null>(null);
  const [defLoading, setDefLoading] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [readingSessionId, setReadingSessionId] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  // The catch (src/lib/catch.ts): undefined while it loads, null when the article has none or
  // the student already tapped it (the article was opened again: it is not asked twice)
  const [catchStatements, setCatchStatements] = useState<string[] | null | undefined>(undefined);
  const [catchAnswered, setCatchAnswered] = useState<CatchAnswered | null>(null);
  // "I'm done reading" was tapped. If the catch is still being written then, the reader waits a
  // few seconds for it and goes on without it
  const [doneReading, setDoneReading] = useState(false);
  const [catchGaveUp, setCatchGaveUp] = useState(false);
  const catchWaiting = doneReading && catchStatements === undefined && !catchGaveUp;
  const showCatch = doneReading && !!catchStatements && !catchGaveUp;
  const feedbackOpen = showFeedbackModal || (doneReading && (catchGaveUp || catchStatements === null));

  useEffect(() => {
    fetch(`/api/articles/${id}`).then((r) => r.json()).then((a) => {
      setArticle(a);
      setLiked(a.liked);
    });
    // Create a reading session when the student opens the article
    fetch("/api/reading-sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId: parseInt(id as string) }),
    }).then((r) => r.json()).then((data) => {
      setReadingSessionId(data.readingSessionId);
    });
    // The catch loads while the student reads. Any failure means no catch, never a stuck reader
    fetch(`/api/articles/${id}/catch`).then((r) => r.json()).then((data) => {
      setCatchStatements(Array.isArray(data?.catch?.statements) && !data.answered ? data.catch.statements : null);
    }).catch(() => setCatchStatements(null));
  }, [id]);

  useEffect(() => {
    if (!catchWaiting) return;
    const timer = setTimeout(() => setCatchGaveUp(true), 6000);
    return () => clearTimeout(timer);
  }, [catchWaiting]);

  useEffect(() => {
    if (!article) return;

    const wordCount = article.bodyText.split(/\s+/).length;
    const level = article.readingLevel || 2;
    const minSeconds = 45;

    setSecondsLeft(minSeconds);

    const interval = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [article]);

  const handleWordClick = useCallback(async (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName !== "SPAN" || !target.dataset.word) return;

    const word = target.dataset.word;
    const sentence = target.closest("p, li, blockquote")?.textContent || "";

    setDefLoading(true);
    setDefinition({ word, text: "" });

    const res = await fetch(`/api/articles/${id}/define`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word, sentence }),
    });
    const data = await res.json();
    setDefinition({ word, text: data.definition });
    setDefLoading(false);
  }, [id]);

  async function handleFeedback(value: boolean) {
    if (transitioning) return;
    setLiked(value);
    setTransitioning(true);

    // Save feedback only — article stays unread until conversation completes
    await fetch(`/api/articles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ liked: value }),
    });

    // Longer pause for transition animation, then start conversation
    setTimeout(async () => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readingSessionId }),
      });
      const data = await res.json();
      router.push(`/student/conversation/${data.conversationId}`);
    }, 2000);
  }

  if (!article) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-5 h-5 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const waiting = secondsLeft === null || secondsLeft > 0;

  return (
    <div className="min-h-screen">
      {/* No bar of our own: Compass's bar above already names Reading and has the X */}
      <article className="max-w-[704px] mx-auto px-5 pt-5 pb-8 sm:px-8 sm:pt-7" onClick={handleWordClick}>
        <div className="flex items-center justify-between mb-5">
          <button onClick={() => router.push("/student")} className="min-h-11 text-[15px] font-semibold text-[var(--quiet-ink)] hover:text-[var(--fg)] transition">
            ‹ Articles
          </button>
          <button
            onClick={() => setFontSize((s) => (s >= 23 ? 17 : s + 2))}
            aria-label="Text size"
            className="min-h-11 px-4 text-[15px] font-semibold border border-[var(--border)] rounded-full hover:border-[var(--accent)] transition"
          >
            Aa
          </button>
        </div>
        <h1 className="text-[26px] sm:text-[30px] leading-tight font-semibold mb-2 [text-wrap:balance]">{article.title}</h1>
        <p className="text-sm text-[var(--muted)] mb-7">{article.topic}{article.topic ? " · " : ""}{article.estimatedReadTime} min</p>
        <div className="reader-body" style={{ fontSize: `${fontSize}px` }}>
          <ArticleBody text={article.bodyText} tappable />
        </div>

        {article.sources && article.sources.length > 0 && (
          <div className="mt-8 pt-4 border-t border-[var(--border)]">
            <button
              onClick={() => setShowSources(!showSources)}
              className="text-[13px] font-semibold text-[var(--muted)] hover:text-[var(--fg)] transition"
            >
              {showSources ? "Hide sources ▾" : "Sources ▸"}
            </button>
            {showSources && (
              <p className="text-[13px] text-[var(--muted)] mt-2">
                {article.sources.join(", ")}
              </p>
            )}
          </div>
        )}

        {/* Done reading button, then the catch in its place: the article stays above it to look back at */}
        {showCatch && catchStatements ? (
          <CatchCard
            articleId={String(id)}
            statements={catchStatements}
            answered={catchAnswered}
            onAnswered={setCatchAnswered}
            onContinue={() => setShowFeedbackModal(true)}
          />
        ) : (
          <div className="mt-10 pt-7 border-t border-[var(--border)] flex flex-col items-center gap-2 pb-4">
            <button
              onClick={() => setDoneReading(true)}
              disabled={waiting || catchWaiting}
              className={`min-h-11 px-7 py-3 rounded-full text-[15px] font-semibold transition ${
                waiting || catchWaiting
                  ? "bg-[var(--track)] text-[var(--muted)] cursor-not-allowed"
                  : "bg-[var(--accent)] text-[var(--c-accent-ink)] hover:bg-[var(--accent-hover)]"
              }`}
            >
              {secondsLeft !== null && secondsLeft > 0
                ? `Keep reading · ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`
                : catchWaiting ? "One moment…" : <>I&apos;m done reading</>}
            </button>
            <p className="text-[13px] text-[var(--muted)]">Tap any word to see what it means.</p>
          </div>
        )}
      </article>

      {/* Feedback modal — no escape, must click Yes or No → transitions to conversation */}
      {feedbackOpen && (
        <div role="dialog" aria-modal="true" aria-label="Did you like this article?" className="fixed inset-0 bg-[rgba(15,15,20,0.28)] z-50 flex items-center justify-center p-5">
          <div className="bg-[var(--surface)] rounded-2xl shadow-xl px-6 py-7 max-w-[360px] w-full text-center animate-fade-in">
            {transitioning ? (
              <div className="flex flex-col items-center gap-4 py-2 animate-fade-in">
                <div className="w-14 h-14 rounded-full flex items-center justify-center bg-[var(--accent-soft)]" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 4v-4A2 2 0 0 1 5 13z" /></svg>
                </div>
                <p className="text-[16px] font-semibold">Let&apos;s discuss what you read</p>
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            ) : (
              <>
                <p className="text-xl font-semibold mb-5">Did you like this article?</p>
                <div className="flex gap-2.5">
                  <button
                    onClick={() => handleFeedback(true)}
                    className="flex-1 min-h-11 py-2.5 rounded-full text-[15px] font-semibold border border-[var(--border)] hover:border-[var(--accent)] transition"
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => handleFeedback(false)}
                    className="flex-1 min-h-11 py-2.5 rounded-full text-[15px] font-semibold border border-[var(--border)] hover:border-[var(--accent)] transition"
                  >
                    Not really
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Definition card */}
      {definition && (
        <div className="fixed inset-x-0 bottom-0 p-4 flex justify-center z-40 pointer-events-none">
          <div className="pointer-events-auto bg-[var(--surface)] border border-[var(--quiet-line)] rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.14)] px-[18px] py-4 max-w-[520px] w-full animate-fade-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[17px] font-semibold">{definition.word}</span>
                {defLoading ? (
                  <p className="text-[15px] text-[var(--muted)] mt-1">Looking up…</p>
                ) : (
                  <p className="text-[15px] text-[var(--quiet-ink)] mt-1">{definition.text}</p>
                )}
              </div>
              <button onClick={() => setDefinition(null)} aria-label="Close" className="w-11 h-11 -mr-2.5 -mt-2 flex-shrink-0 rounded-full text-[var(--quiet-ink)] hover:bg-[var(--track)] text-lg">×</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
