"use client";

import { useState, useRef, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { CompassReport, LEVEL_CHANGED_EVENT } from "@/components/CompassReport";
import { ArticleBody } from "@/components/ArticleBody";
import { chatTurn } from "@/lib/chat-stream";
import { DiscussionBar } from "@/components/DiscussionBar";
import { SigmaMark } from "@/components/SigmaMark";
import { FinishFireworks } from "@/components/FinishFireworks";

interface Message {
  role: "user" | "assistant";
  content: string;
  type?: string;
}

interface ArticleData {
  title: string;
  topic: string;
  bodyText: string;
}

export default function ConversationPage() {
  const { id } = useParams();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [complete, setComplete] = useState(false);
  const [selfAssessment, setSelfAssessment] = useState<string | null>(null);
  const [studentTurnCount, setStudentTurnCount] = useState(0);
  const [progressScore, setProgressScore] = useState(0);
  // Answer points (src/lib/answer-points.ts): the bar moves by answer quality, good answers' points rise above it
  const [answerPoints, setAnswerPoints] = useState(false);
  const [pop, setPop] = useState<{ points: number; key: number } | null>(null);
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [coachingFeedback, setCoachingFeedback] = useState<string | null>(null);
  const [feedbackSecondsLeft, setFeedbackSecondsLeft] = useState<number | null>(null);
  // The wrap-up window waits while the last answer's points rise above the bar, so they are seen
  const [wrapOpen, setWrapOpen] = useState(false);
  // Compass reads this hidden block when the discussion ends (app contract 2.2)
  const [compassReport, setCompassReport] = useState<object | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, coachingFeedback]);

  // Coaching feedback countdown timer
  useEffect(() => {
    if (!wrapOpen || feedbackSecondsLeft === null || feedbackSecondsLeft <= 0) return;
    const timer = setTimeout(() => setFeedbackSecondsLeft(feedbackSecondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [feedbackSecondsLeft, wrapOpen]);

  // Open the wrap-up window when the discussion ends: at once, or after the last points have risen
  useEffect(() => {
    if (!complete || wrapOpen) return;
    const lastPopFresh = pop !== null && Date.now() - pop.key < 2600;
    const timer = setTimeout(() => setWrapOpen(true), lastPopFresh ? 2600 - (Date.now() - pop.key) : 0);
    return () => clearTimeout(timer);
  }, [complete, wrapOpen, pop]);

  // Load article data
  useEffect(() => {
    fetch(`/api/conversations/${id}/article`).then(r => r.json()).then(data => {
      if (data.error) return;
      setArticle(data);
      // Never backwards: a chat reply that got here first already holds a later bar
      if (typeof data.progressScore === "number") setProgressScore((p) => Math.max(p, data.progressScore));
    });
  }, [id]);

  // Start or resume conversation. The opener may stream in word by word; an existing
  // conversation comes back whole.
  useEffect(() => {
    setLoading(true);
    const openerDelta = (text: string) => setMessages(prev => prev.length === 0
      ? [{ role: "assistant", content: text }]
      : [{ ...prev[0], content: prev[0].content + text }]);
    chatTurn(String(id), "__resume_check__", openerDelta)
      .then((data) => {
        if (data.error) {
          // Conversation not found (deleted by reset) — go back to dashboard
          router.push("/student");
          return;
        }
        if (data.existingMessages && data.existingMessages.length > 0) {
          setMessages(data.existingMessages as Message[]);
          setStudentTurnCount((data.existingMessages as Message[]).filter((m) => m.role === "user").length);
          if (data.progressScore !== undefined) setProgressScore(data.progressScore);
          if (data.answerPoints) setAnswerPoints(true);
          if (data.complete) {
            setComplete(true);
            if (data.compassReport) setCompassReport(data.compassReport);
            // Check if coaching feedback already persisted — no timer on resume
            const coachingMsg = data.existingMessages.find((m) => m.type === "coaching");
            if (coachingMsg) setCoachingFeedback(coachingMsg.content);
          }
        } else if (data.message) {
          setMessages([{ role: "assistant", content: data.message }]);
          if (data.answerPoints) setAnswerPoints(true);
          // The bar may already hold the catch's points (src/lib/catch.ts)
          if (data.progressScore !== undefined) setProgressScore(data.progressScore);
        }
        setLoading(false);
      })
      .catch(() => {
        // Retry once — the AI opener is critical for the conversation
        setMessages([]);
        chatTurn(String(id), "__resume_check__", openerDelta)
          .then((data) => {
            if (data.error) { router.push("/student"); return; }
            if (data.answerPoints) setAnswerPoints(true);
            if (data.existingMessages && data.existingMessages.length > 0) {
              setMessages(data.existingMessages as Message[]);
              if (data.progressScore !== undefined) setProgressScore(data.progressScore);
              if (data.complete) setComplete(true);
            } else if (data.message) {
              setMessages([{ role: "assistant", content: data.message }]);
              if (data.progressScore !== undefined) setProgressScore(data.progressScore);
            }
            setLoading(false);
          })
          .catch(() => router.push("/student"));
      });
  }, [id]);

  async function handleSend() {
    if (!input.trim() || loading) return;
    const userMessage = input.trim();
    setInput("");

    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setStudentTurnCount((prev) => prev + 1);
    setLoading(true);

    try {
      // The reply streams in as it is written (redesigned tutor) or arrives whole (classic)
      // The streamed text accumulates here and each update shows the whole of it so far, so the
      // order React runs the updaters in doesn't matter. The student's message was appended
      // above, so a trailing assistant message is always this reply.
      let streamed = "";
      const showReply = (content: string) => setMessages((prev) => {
        const last = prev[prev.length - 1];
        const reply = { role: "assistant" as const, content };
        return last?.role === "assistant" ? [...prev.slice(0, -1), reply] : [...prev, reply];
      });
      const data = await chatTurn(String(id), userMessage, text => {
        streamed += text;
        showReply(streamed);
      });
      showReply(data.message ?? "");
      if (data.progressScore !== undefined) setProgressScore(data.progressScore);
      if (data.answerPoints) {
        setAnswerPoints(true);
        if (typeof data.points === "number") setPop({ points: data.points, key: Date.now() });
      }
      if (data.complete) {
        setComplete(true);
        if (data.compassReport) setCompassReport(data.compassReport);
        // Level progression ran with the report, so the level block may need to change
        window.dispatchEvent(new Event(LEVEL_CHANGED_EVENT));
        if (data.coachingFeedback) {
          setCoachingFeedback(data.coachingFeedback);
          setFeedbackSecondsLeft(5);
        }
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  async function handleSelfAssess(value: string) {
    setSelfAssessment(value);
    const res = await fetch(`/api/conversations/${id}/self-assess`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assessment: value }),
    });
    const data = await res.json().catch(() => null);
    if (data?.compassReport) setCompassReport(data.compassReport);
    setTimeout(() => router.push("/student"), 1200);
  }

  function renderArticleBody(text: string) {
    return (
      <div className="text-[16px] leading-[1.75] text-[var(--fg)]">
        <ArticleBody text={text} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <CompassReport report={compassReport} />
      {/* No bar of our own: Compass's bar above already says where the student is and has the X */}

      {/* Two-column layout */}
      <div className="flex flex-1 min-h-0">
        {/* Article Panel — always visible */}
        {article && (
          <>
            {/* From 700 wide (tablets, open folding phones, computers): the article stays on the
                left while the student answers on the right. It shares the width evenly until
                there is room for its full 580. */}
            <div className="hidden min-[700px]:flex w-1/2 lg:w-[580px] border-r border-[var(--border)] flex-col bg-[var(--page)] flex-shrink-0">
              <div className="flex-1 overflow-y-auto px-6 py-7 lg:px-8 lg:py-8">
                <h2 className="text-[21px] font-semibold mb-1 leading-snug">{article.title}</h2>
                <p className="text-[13px] text-[var(--muted)] mb-5">{article.topic}</p>
                {renderArticleBody(article.bodyText)}
              </div>
            </div>
          </>
        )}

        {/* Chat column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* A phone held upright is too narrow for two columns: an Article button above the chat opens it from the bottom */}
          {article && <MobileArticleDrawer article={article} renderBody={renderArticleBody} />}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-[680px] mx-auto w-full px-4 py-5 min-[700px]:pt-6 sm:px-6 space-y-3.5">
              {messages.filter((msg) => msg.content !== "I just finished reading the article." && msg.type !== "coaching").map((msg, i) => (
                msg.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tr-md text-[16px] leading-relaxed bg-[var(--accent)] text-[var(--c-accent-ink)]">
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex gap-2.5 items-start max-w-[88%]">
                    <SigmaMark />
                    <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-md text-[16px] leading-relaxed bg-[var(--track)] text-[var(--fg)]">
                      {msg.content}
                    </div>
                  </div>
                )
              ))}
              {loading && !complete && messages[messages.length - 1]?.role !== "assistant" && (
                <div className="flex gap-2.5 items-start">
                  <SigmaMark />
                  <div className="px-4 py-3.5 bg-[var(--track)] rounded-2xl rounded-tl-md">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-[var(--muted)] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 bg-[var(--muted)] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 bg-[var(--muted)] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          {(!complete || answerPoints) && (
            <div className="px-4 pt-3 pb-4 sm:px-6 border-t border-[var(--border)]">
              <div className="max-w-[632px] mx-auto">
                {/* With answer points the bar stays in place when the discussion ends, so the last fill is seen */}
                {answerPoints && <DiscussionBar progress={progressScore} answerPoints pop={pop} />}
                {!complete && (
                  <>
                    {!answerPoints && <DiscussionBar progress={progressScore} answerPoints={false} pop={null} />}
                    <div className="flex gap-2 items-center mt-3">
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSend()}
                        placeholder="Type your answer…"
                        className="flex-1 min-w-0 px-4 py-2.5 min-h-[46px] border border-[var(--border)] rounded-full text-[16px] outline-none focus:border-[var(--accent)] transition"
                        disabled={loading}
                        autoFocus
                      />
                      <button
                        onClick={handleSend}
                        disabled={loading || !input.trim()}
                        aria-label="Send"
                        className="w-[46px] h-[46px] flex-shrink-0 rounded-full bg-[var(--accent)] flex items-center justify-center hover:bg-[var(--accent-hover)] transition disabled:opacity-40"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* The discussion is over: "Article finished!", what they did well and the self-check, in a window over it (owner, 5 Dec 2026) */}
      {complete && wrapOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="finish-title" className="fixed inset-0 z-50 bg-[rgba(15,15,20,0.28)] flex items-center justify-center p-3 sm:p-5">
          <div className="relative bg-[var(--surface)] rounded-2xl shadow-xl w-full max-w-[560px] max-h-full overflow-y-auto px-3 py-[18px] sm:px-6 sm:py-6 animate-fade-in">
            {/* The article is done: say so first, with a small burst of fireworks (owner, 7 Dec 2026) */}
            <FinishFireworks />
            <div className="relative">
              <div className="flex flex-col items-center text-center pt-2 pb-4">
                <span aria-hidden="true" className="w-11 h-11 rounded-full bg-[var(--c-good-soft)] text-[var(--c-good)] flex items-center justify-center mb-2.5">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </span>
                <h2 id="finish-title" className="text-[22px] font-semibold tracking-[-0.01em]">Article finished!</h2>
              </div>
              {coachingFeedback && (
                <div className="border-t border-[var(--border)] pt-4 text-[16px] leading-relaxed space-y-3">
                  {coachingFeedback.split(/\n\n+/).map((section, i) => {
                    const lines = section.trim().split('\n');
                    const header = lines[0];
                    const body = lines.slice(1).join('\n').trim();
                    return (
                      <div key={i}>
                        <p className="font-semibold text-[15px] text-[var(--c-good)] mb-0.5">{header}</p>
                        <p>{body}</p>
                      </div>
                    );
                  })}
                </div>
              )}
              {!selfAssessment ? (
                <div className="text-center">
                  <p className={`text-[16px] font-semibold mb-3 ${coachingFeedback ? "mt-5" : "mt-1"}`}>How well do you think you understood this article?</p>
                  {/* All four in one row at every size (owner, 5 Dec 2026), each in its own colour so they are easy to tell apart (owner, 7 Dec 2026) */}
                  <div className={`grid grid-cols-4 gap-1.5 sm:gap-2 ${feedbackSecondsLeft != null && feedbackSecondsLeft > 0 ? "opacity-40" : ""}`}>
                    {[
                      { value: "really_well", label: "Really well", bg: "bg-[var(--c-good)]" },
                      { value: "pretty_well", label: "Pretty well", bg: "bg-[var(--c-focus)]" },
                      { value: "not_sure", label: "Not sure", bg: "bg-[var(--c-warn)]" },
                      { value: "lost", label: "I was lost", bg: "bg-[var(--c-miss)]" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => handleSelfAssess(opt.value)}
                        disabled={feedbackSecondsLeft != null && feedbackSecondsLeft > 0}
                        className={`min-h-12 px-0.5 sm:px-2 text-[13px] min-[360px]:text-sm sm:text-[15px] font-semibold whitespace-nowrap text-[var(--c-accent-ink)] rounded-full hover:brightness-90 transition ${opt.bg}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {feedbackSecondsLeft != null && feedbackSecondsLeft > 0 && (
                    <p className="text-[13px] text-[var(--muted)] mt-3">Take a moment to read your feedback ({feedbackSecondsLeft}s)</p>
                  )}
                </div>
              ) : (
                <div className="text-center pt-5 pb-1">
                  <p className="text-[16px] font-semibold">Thanks!</p>
                  <p className="text-[13px] text-[var(--muted)] mt-1">Taking you back…</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Narrow-screen article drawer
function MobileArticleDrawer({ article, renderBody }: { article: ArticleData; renderBody: (text: string) => React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-[700px]:hidden flex justify-center pt-2.5 pb-2 border-b border-[var(--border)]">
      <button
        onClick={() => setOpen(true)}
        className="min-h-11 px-4 bg-[var(--surface)] border border-[var(--border)] rounded-full text-[15px] font-semibold"
      >
        Article
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col">
          <div className="flex-1 bg-[rgba(15,15,20,0.28)]" onClick={() => setOpen(false)} />
          <div className="bg-[var(--surface)] rounded-t-[18px] shadow-lg flex flex-col" style={{ height: "72vh" }}>
            <div className="px-5 py-2.5 border-b border-[var(--border)] flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Article</h2>
              <button onClick={() => setOpen(false)} className="min-h-11 px-4 text-[15px] font-semibold border border-[var(--border)] rounded-full">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <h3 className="text-[21px] font-semibold leading-snug mb-1">{article.title}</h3>
              <p className="text-[13px] text-[var(--muted)] mb-5">{article.topic}</p>
              {renderBody(article.bodyText)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
