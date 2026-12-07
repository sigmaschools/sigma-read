"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { markdownToPlainText } from "@/lib/markdown";
import { orderFeed } from "@/lib/feed-order";

interface Article {
  id: number;
  title: string;
  topic: string;
  bodyText: string;
  estimatedReadTime: number;
  read: boolean;
  category: string | null;
  createdAt: string;
}

// The device's time zone, so "today" (goal, cap, favorites) is the student's own day
function deviceZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
}

/** The quiet line under a card's summary: what it's about */
function articleTopic(article: Article) {
  if (article.category === "tutorial") return "Welcome";
  return article.category === "news" ? "" : article.topic;
}

function articleSummary(text: string, title: string): string {
  const clean = markdownToPlainText(text).replace(/\s+/g, " ").trim();
  const sentences = clean.match(/[^.!?]+[.!?]+/g) || [];
  if (sentences.length === 0) return clean.slice(0, 180);

  // Always skip sentence 1 — it almost always restates the title.
  // Start from sentence 2 (index 1) and grab enough to fill 140-180 chars.
  const start = sentences.length > 2 ? 1 : 0;
  let result = "";
  for (let i = start; i < sentences.length; i++) {
    const candidate = result + sentences[i].trim() + " ";
    if (result.length > 0 && candidate.length > 180) break;
    result = candidate;
    if (result.length >= 140) break;
  }

  // If we didn't get enough from skipping, fall back to including sentence 1
  if (result.trim().length < 80 && start === 1) {
    result = "";
    for (let i = 0; i < sentences.length; i++) {
      const candidate = result + sentences[i].trim() + " ";
      if (result.length > 0 && candidate.length > 180) break;
      result = candidate;
      if (result.length >= 140) break;
    }
  }

  return result.trim() || clean.slice(0, 180);
}

export default function StudentHome() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [userName, setUserName] = useState("");
  const [completedToday, setCompletedToday] = useState<{title: string, id: number}[]>([]);
  const [goalReached, setGoalReached] = useState(false);
  const [showFavoritePick, setShowFavoritePick] = useState(false);
  const [showGoalChat, setShowGoalChat] = useState(false);
  const [goalChatInput, setGoalChatInput] = useState("");
  const [favoritePicked, setFavoritePicked] = useState(false);
  const [totalSessions, setTotalSessions] = useState(0);
  const [showRating, setShowRating] = useState(false);
  // "Still into these?" topics, offered instead of the "tomorrow" question about every two weeks
  const [checkinTopics, setCheckinTopics] = useState<{ slug: string; label: string }[]>([]);
  const [checkinAnswers, setCheckinAnswers] = useState<Record<string, string>>({});
  const [showCheckin, setShowCheckin] = useState(false);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  // Compass sets the day's goal; three until the server says otherwise
  const [dailyGoal, setDailyGoal] = useState(3);
  const router = useRouter();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const meRes = await fetch("/api/auth/me");
    const me = await meRes.json();
    if (me.error) { router.push("/open-from-compass"); return; }
    if (me.role !== "student") { router.push("/open-from-compass"); return; }
    if (!me.onboardingComplete) { router.push("/student/onboarding"); return; }
    // First articles still being found or written: back to the tutorial cards, which wait for them
    if (me.starterArticlesPending) { router.push("/student/onboarding?cards=1"); return; }
    setUserName(me.name);

    const progRes = await fetch(`/api/student/daily-progress?tz=${encodeURIComponent(deviceZone())}`);
    const prog = await progRes.json();
    if (!prog.error) {
      setCompletedToday(prog.completedToday || []);
      setTotalSessions(prog.totalSessions || 0);
      if (prog.dailyGoal > 0) setDailyGoal(prog.dailyGoal);
      if (prog.count >= prog.dailyGoal && prog.count > 0) {
        setGoalReached(true);
        // Show favorite pick if they haven't picked one today
        if (!prog.favoritePicked) setShowFavoritePick(true);
        setCheckinTopics(prog.interestCheckin || []);
        // Show rating prompt every 20 sessions
        if ((prog.totalSessions || 0) % 20 === 0 && prog.totalSessions > 0) setShowRating(true);
      }
    }

    const artRes = await fetch("/api/articles");
    let arts = await artRes.json();
    const unread = arts.filter((a: Article) => !a.read);

    // If fewer than 5 unread, auto-serve from cache. A brand-new student starts with the three
    // articles picked from their interests, so only top up if those came up short.
    const isFirstVisit = !prog.error && (prog.totalSessions || 0) === 0;
    if (unread.length < (isFirstVisit ? 3 : 5)) {
      await fetch(`/api/articles/serve-cached?tz=${encodeURIComponent(deviceZone())}`, { method: "POST" });
      const refreshRes = await fetch("/api/articles");
      arts = await refreshRes.json();
    }

    setArticles(arts);
    setLoading(false);
  }

  

  async function saveCheckin(answers: Record<string, string>) {
    setShowCheckin(false);
    await fetch("/api/student/interest-checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: Object.entries(answers).map(([slug, answer]) => ({ slug, answer })) }),
    }).catch(() => {});
  }

  // Show up to 5 unread articles: tutorial first, then by the day they were served, newest day
  // first (this morning's stories for the student's own interests lead), oldest first within a
  // day so a same-day top-up never hides the starter articles (src/lib/feed-order.ts)
  const unread = articles.filter((a) => !a.read);
  const visible = orderFeed(unread).slice(0, 5);
  const readArticles = articles.filter((a) => a.read);
  const totalRead = readArticles.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-5 h-5 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const pill = "px-4 py-2 text-[15px] font-semibold bg-[var(--surface)] border border-[var(--border)] rounded-full hover:border-[var(--accent)] transition";
  const row = "flex items-center gap-2.5 w-full text-left px-4 py-3 text-[15px] font-semibold border border-[var(--quiet-line)] rounded-xl";
  const check = (
    <span className="w-[22px] h-[22px] rounded-full bg-[var(--green)] flex items-center justify-center flex-shrink-0" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="w-[13px] h-[13px]" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </span>
  );

  // The day's end: one card on Compass's soft page, a question at a time, then the end screen
  if (goalReached && completedToday.length >= dailyGoal) {
    const asking = showFavoritePick || showGoalChat || showRating || showCheckin;
    return (
      <div className="min-h-screen flex items-center justify-center px-5 py-10 bg-[var(--page)]">
        {/* The day's end screen: Compass's doneWhen matches #finished and closes Sigma Read (app contract 2.1) */}
        <div id={asking ? undefined : "finished"} className="w-full max-w-[460px] bg-[var(--surface)] border border-[var(--quiet-line)] rounded-[18px] px-6 py-8 sm:px-8 text-center animate-fade-in">
          <div className="w-14 h-14 rounded-full bg-[var(--green)] flex items-center justify-center mx-auto mb-4" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </div>
          <h1 className="text-2xl font-semibold mb-1.5">{asking ? "Nice reading today" : "Done for today"}</h1>
          <p className="text-[16px] text-[var(--quiet-ink)] mb-5">
            {asking
              ? `You read ${completedToday.length} ${completedToday.length === 1 ? "article" : "articles"} today.`
              : "See you tomorrow."}
          </p>

          <div className="text-left">
            {/* Favorite Pick */}
            {showFavoritePick && !favoritePicked && (
              <div>
                <p className="text-[15px] font-semibold mb-2.5">Which one was your favorite?</p>
                <div className="space-y-2">
                  {completedToday.map((c) => (
                    <button
                      key={c.id}
                      onClick={async () => {
                        await fetch("/api/articles/favorite", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ articleId: c.id }),
                        });
                        setFavoritePicked(true);
                        setShowFavoritePick(false);
                        if (checkinTopics.length > 0) setShowCheckin(true);
                        else setShowGoalChat(true);
                      }}
                      className={`${row} hover:border-[var(--accent)] transition`}
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Still into these? */}
            {showCheckin && (
              <div className="animate-fade-in">
                <p className="text-[15px] font-semibold mb-2.5">Still into these?</p>
                <div className="space-y-3">
                  {checkinTopics.filter(t => !checkinAnswers[t.slug]).map((t) => (
                    <div key={t.slug}>
                      <p className="text-[15px] mb-1.5">{t.label}</p>
                      <div className="flex gap-2 flex-wrap">
                        {[
                          { label: "Still love it", value: "keep" },
                          { label: "Not as much", value: "less" },
                          { label: "No more", value: "reject" },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => {
                              const next = { ...checkinAnswers, [t.slug]: opt.value };
                              setCheckinAnswers(next);
                              if (checkinTopics.every(c => next[c.slug])) saveCheckin(next);
                            }}
                            className="px-3.5 py-1.5 text-sm font-semibold bg-[var(--surface)] border border-[var(--border)] rounded-full hover:border-[var(--accent)] transition"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => saveCheckin(checkinAnswers)}
                  className="mt-3 text-sm font-semibold text-[var(--muted)] hover:text-[var(--fg)]"
                >
                  Skip
                </button>
              </div>
            )}

            {/* Post-goal Chat */}
            {showGoalChat && (
              <div className="animate-fade-in">
                <p className="text-[15px] font-semibold mb-2.5">Is there anything you want to read about tomorrow?</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={goalChatInput}
                    onChange={(e) => setGoalChatInput(e.target.value)}
                    placeholder="Tell us a topic…"
                    className="flex-1 min-w-0 px-4 py-2.5 text-[16px] border border-[var(--border)] rounded-full focus:outline-none focus:border-[var(--accent)]"
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && goalChatInput.trim()) {
                        await fetch("/api/articles/feed-event", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ eventType: "interest_suggestion", metadata: { text: goalChatInput } }),
                        });
                        setShowGoalChat(false);
                      }
                    }}
                  />
                  <button
                    onClick={async () => {
                      if (goalChatInput.trim()) {
                        await fetch("/api/articles/feed-event", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ eventType: "interest_suggestion", metadata: { text: goalChatInput } }),
                        });
                      }
                      setShowGoalChat(false);
                    }}
                    className="px-5 py-2.5 text-[15px] font-semibold bg-[var(--accent)] text-[var(--c-accent-ink)] rounded-full hover:bg-[var(--accent-hover)] transition"
                  >
                    {goalChatInput.trim() ? "Send" : "Skip"}
                  </button>
                </div>
              </div>
            )}

            {/* Rating prompt (every 20 sessions) */}
            {showRating && !ratingSubmitted && !showFavoritePick && !showGoalChat && !showCheckin && (
              <div className="animate-fade-in">
                <p className="text-[15px] font-semibold mb-2.5">How are the articles we&apos;re picking for you?</p>
                <div className="flex gap-2 flex-wrap">
                  {[
                    { label: "Love them", value: "love" },
                    { label: "They're okay", value: "okay" },
                    { label: "Not great", value: "not_great" },
                    { label: "Bad", value: "bad" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={async () => {
                        if (opt.value === "not_great" || opt.value === "bad") {
                          const feedback = prompt("What can we do better?");
                          await fetch("/api/articles/rate", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ rating: opt.value, feedbackText: feedback }),
                          });
                        } else {
                          await fetch("/api/articles/rate", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ rating: opt.value }),
                          });
                        }
                        setRatingSubmitted(true);
                        setShowRating(false);
                      }}
                      className={pill}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* The end: what they read today */}
            {!asking && (
              <div className="space-y-2">
                {completedToday.map((c) => (
                  <div key={c.id} className={row}>{check}{c.title}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <main className="max-w-[760px] mx-auto px-5 py-6 sm:px-7 sm:py-9">
        <h1 className="text-[26px] font-semibold leading-tight">Hi {userName?.split(" ")[0]}</h1>
        {totalRead === 0 && (
          <p className="text-[15px] text-[var(--quiet-ink)] mt-1">Pick an article below to get started.</p>
        )}

        {/* The day's goal, as Compass draws it: a violet line, green when met */}
        <div className="mt-6">
          <div className="flex justify-between items-baseline text-sm font-semibold mb-2.5">
            <span>Today&apos;s reading</span>
            <span className="tabular-nums">{completedToday.length} <span className="font-medium text-[var(--muted)]">of {dailyGoal}</span></span>
          </div>
          <div className="h-2 rounded-full bg-[var(--track)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${completedToday.length >= dailyGoal ? "bg-[var(--green)]" : "bg-[var(--accent)]"}`}
              style={{ width: `${Math.min(100, (completedToday.length / Math.max(1, dailyGoal)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Available Articles: only until the day's goal is reached. Then the day is done and Compass
            moves on, so the student reads a book or does something else instead of more articles. */}
        {!goalReached && visible.length > 0 && (
          <>
            <h2 className="text-sm font-semibold text-[var(--muted)] mt-8 mb-3">Pick an article</h2>
            {/* One column at every size (owner, 5 Dec 2026) */}
            <div className="space-y-3">
              {visible.map((article) => (
                <Link
                  key={article.id}
                  href={`/student/read/${article.id}`}
                  className="block px-[18px] py-4 bg-[var(--surface)] border border-[var(--quiet-line)] rounded-xl hover:border-[var(--accent)] hover:shadow-[0_4px_16px_var(--c-shadow-strong)] transition"
                >
                  <h3 className="font-semibold text-[17px] leading-snug">{article.title}</h3>
                  <p className="text-sm text-[var(--quiet-ink)] mt-1 line-clamp-2">{articleSummary(article.bodyText, article.title)}</p>
                  <p className="text-[13px] text-[var(--muted)] mt-2">
                    {articleTopic(article)}{articleTopic(article) ? " · " : ""}{article.estimatedReadTime} min
                  </p>
                </Link>
              ))}
            </div>
          </>
        )}

        {/* Read today, like Compass's finished subjects: a dashed card with a green check */}
        {completedToday.length > 0 && !goalReached && (
          <>
            <h2 className="text-sm font-semibold text-[var(--muted)] mt-8 mb-3">Read today</h2>
            <div className="space-y-3">
              {completedToday.map((completed, i) => (
                <div
                  key={i}
                  className="px-[18px] py-4 bg-[var(--done-bg)] border border-dashed border-[var(--quiet-line)] rounded-xl flex items-center gap-2.5"
                >
                  {check}
                  <p className="text-[17px] font-semibold text-[var(--muted)]">{completed.title}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
