"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SigmaMark } from "@/components/SigmaMark";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface StarterProgress {
  ready: number;
  total: number;
  done: boolean;
}

/** The tutorial: shown after the interest chat, while the first articles are found or written */
const tutorialCards = [
  { icon: "M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z", title: "Articles picked for you", body: "Every day you'll get articles about things you like." },
  { icon: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 4v-4A2 2 0 0 1 5 13z", title: "Then chat about it", body: "After you read, you'll chat with Sigma about it. It's not a test. The article stays open." },
  { icon: "M5 12.5l4.5 4.5L19 7.5", title: "That's it", body: "Read three articles a day and talk about each one with Sigma." },
];

/** Tap-to-add ideas for students who aren't sure what to say */
const topicIdeas = ["Animals", "Space", "Sports", "Video games", "How things work", "History", "Art", "Cooking", "Weather", "Inventions"];

/** Stop waiting for the first articles after this long; the home page fills the feed from the cache */
const MAX_WAIT_MS = 150_000;
const POLL_MS = 3000;

export default function OnboardingPageWrapper() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="w-5 h-5 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>}>
      <OnboardingPage />
    </Suspense>
  );
}

function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // ?demo=true replays the cards from the menu; ?cards=1 resumes them while articles are still coming
  const isDemo = searchParams.get("demo") === "true";
  const cardsOnly = isDemo || searchParams.get("cards") === "1";

  const [phase, setPhase] = useState<"chat" | "cards">(cardsOnly ? "cards" : "chat");
  const [cardStep, setCardStep] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // Set once the profile is saved: the chat is over, so sending stays off
  const [chatDone, setChatDone] = useState(false);
  const [progress, setProgress] = useState<StarterProgress | null>(null);
  const [waitedTooLong, setWaitedTooLong] = useState(false);
  const startedRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /** Posts the conversation; returns the tutor's reply, or null after setting an error. */
  async function ask(convo: Message[]): Promise<{ message: string; profileComplete?: boolean } | null> {
    try {
      const res = await fetch("/api/onboarding/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: convo, phase: "interest" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !(data?.message || data?.profileComplete)) {
        setError(data?.error || "Something went wrong. Please try again.");
        return null;
      }
      setError("");
      return data;
    } catch {
      setError("Couldn't reach SigmaRead. Check your connection and try again.");
      return null;
    }
  }

  async function startInterview() {
    setLoading(true);
    const data = await ask([{ role: "user", content: "Hi" }]);
    if (data) setMessages([{ role: "assistant", content: data.message }]);
    setLoading(false);
  }

  // The chat starts as soon as the page opens
  useEffect(() => {
    if (cardsOnly || startedRef.current) return;
    startedRef.current = true;
    startInterview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // While the cards show, check how many first articles are ready
  useEffect(() => {
    if (phase !== "cards" || isDemo) return;
    let stopped = false;
    const started = Date.now();
    async function poll() {
      if (stopped) return;
      try {
        const res = await fetch("/api/onboarding/starter-status");
        if (res.ok) {
          const data: StarterProgress = await res.json();
          setProgress(data);
          if (data.done) return;
        }
      } catch {
        // Try again on the next tick
      }
      if (Date.now() - started > MAX_WAIT_MS) { setWaitedTooLong(true); return; }
      setTimeout(poll, POLL_MS);
    }
    poll();
    return () => { stopped = true; };
  }, [phase, isDemo]);

  async function handleSend() {
    if (!input.trim() || loading || chatDone || messages.length === 0) return;
    const userMessage = input.trim();
    setInput("");

    // The opening "Hi" is sent again so the server sees the same conversation it started
    const newMessages = [...messages, { role: "user" as const, content: userMessage }];
    setMessages(newMessages);
    setLoading(true);

    const data = await ask([{ role: "user", content: "Hi" }, ...newMessages]);
    if (!data) {
      // Put the message back so the student can resend it
      setMessages(messages);
      setInput(userMessage);
      setLoading(false);
      return;
    }

    setMessages(data.message ? [...newMessages, { role: "assistant", content: data.message }] : newMessages);
    if (data.profileComplete) setChatDone(true);
    setLoading(false);
  }



  function addTopic(topic: string) {
    setInput(prev => {
      const parts = prev.split(",").map(p => p.trim()).filter(Boolean);
      if (parts.some(p => p.toLowerCase() === topic.toLowerCase())) return prev;
      return [...parts, topic].join(", ");
    });
  }

  // Tutorial cards
  if (phase === "cards") {
    const card = tutorialCards[cardStep];
    const last = cardStep === tutorialCards.length - 1;
    const articlesReady = isDemo || waitedTooLong || (progress?.done ?? false);
    const waiting = last && !articlesReady;

    function advance() {
      if (!last) setCardStep(cardStep + 1);
      else if (articlesReady) router.push("/student");
    }

    return (
      <div className="flex items-center justify-center min-h-screen px-5 py-10 bg-[var(--page)]">
        <div className="w-full max-w-[460px] bg-[var(--surface)] border border-[var(--quiet-line)] rounded-[18px] px-6 py-8 sm:px-8 text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--accent-soft)] flex items-center justify-center mx-auto mb-5" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="w-[30px] h-[30px]" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={card.icon} /></svg>
          </div>
          <h1 className="text-2xl font-semibold mb-2">{card.title}</h1>
          <p className="text-[var(--quiet-ink)] text-[16px] leading-relaxed mb-7">{card.body}</p>
          <button
            onClick={advance}
            disabled={waiting}
            className="w-full min-h-11 py-3 bg-[var(--accent)] text-[var(--c-accent-ink)] text-[15px] font-semibold rounded-full hover:bg-[var(--accent-hover)] transition disabled:opacity-60"
          >
            {!last ? "Next" : isDemo ? "Back to my articles" : waiting ? "Getting your articles ready…" : "Show me my articles"}
          </button>
          {waiting && (
            <p className="text-sm text-[var(--muted)] mt-3 flex items-center justify-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
              {progress && progress.ready > 0
                ? `${progress.ready} of ${progress.total} ready. This can take a minute.`
                : "Finding articles about what you like. This can take a minute."}
            </p>
          )}

          {/* Progress dots */}
          <div className="flex justify-center gap-1.5 mt-5">
            {tutorialCards.map((_, i) => (
              <div
                key={i}
                className={`h-[7px] rounded-full transition-all ${
                  i === cardStep ? "w-5 bg-[var(--accent)]" : "w-[7px] bg-[var(--border)]"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Interest chat
  // Ideas to tap before the first answer, and again after an answer like "idk"
  const lastAnswer = [...messages].reverse().find(m => m.role === "user")?.content ?? "";
  const stuck = lastAnswer.trim().split(/\s+/).length <= 4
    && /^\s*(idk|i ?d ?k|i don['’]?t know|dunno|not sure|no idea|nothing|none|nope|nah|no|anything|whatever|stuff|um+|hm+)\b/i.test(lastAnswer);
  // ...and whenever Sigma asks for one more interest with ideas (moreInterestsPrompt in onboarding-copy.ts)
  const lastSigma = [...messages].reverse().find(m => m.role === "assistant")?.content ?? "";
  const offered = lastSigma.includes("Pick any that sound good");
  const showIdeas = messages.length > 0 && (messages.length === 1 || stuck || offered) && !loading && !chatDone;
  return (
    <div className="flex flex-col h-screen">
      <div className="flex-1 overflow-y-auto"><div className="max-w-[680px] mx-auto px-4 py-6 sm:px-6 space-y-3.5">
        {messages.map((msg, i) => (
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
        {loading && (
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
        {error && !loading && (
          <div className="flex flex-col items-start gap-2">
            <p className="text-sm text-[var(--danger)]">{error}</p>
            {messages.length === 0 && (
              <button
                onClick={startInterview}
                className="text-sm font-medium text-[var(--accent)] hover:underline"
              >
                Try again
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div></div>

      <div className="px-4 pt-3 pb-4 sm:px-6 border-t border-[var(--border)]"><div className="max-w-[632px] mx-auto">
        {showIdeas && (
          <div className="mb-3">
            <p className="text-[13px] text-[var(--muted)] mb-2">Not sure? Tap a few:</p>
            <div className="flex flex-wrap gap-2">
              {topicIdeas.map(topic => {
                const picked = input.toLowerCase().split(",").map(p => p.trim()).includes(topic.toLowerCase());
                return (
                  <button
                    key={topic}
                    onClick={() => addTopic(topic)}
                    className={`min-h-11 text-sm font-semibold px-3.5 py-1.5 rounded-full border transition ${
                      picked
                        ? "bg-[var(--accent)] text-[var(--c-accent-ink)] border-[var(--accent)]"
                        : "border-[var(--border)] text-[var(--fg)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {chatDone ? (
          // The student reads Sigma's wrap-up, then moves on when ready
          <button
            onClick={() => setPhase("cards")}
            className="w-full min-h-11 py-3 bg-[var(--accent)] text-[var(--c-accent-ink)] text-[15px] font-semibold rounded-full hover:bg-[var(--accent-hover)] transition"
          >
            Next: see how SigmaRead works
          </button>
        ) : (
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Type what you like…"
            className="flex-1 min-w-0 px-4 py-2.5 min-h-[46px] border border-[var(--border)] rounded-full text-[16px] outline-none focus:border-[var(--accent)] transition"
            disabled={loading || chatDone || messages.length === 0}
            autoFocus
          />
          <button
            onClick={handleSend}
            disabled={loading || chatDone || messages.length === 0 || !input.trim()}
            aria-label="Send"
            className="w-[46px] h-[46px] flex-shrink-0 rounded-full bg-[var(--accent)] flex items-center justify-center hover:bg-[var(--accent-hover)] transition disabled:opacity-40"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>
        )}
      </div></div>
    </div>
  );
}
