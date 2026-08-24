"use client";

import { useState } from "react";
import Link from "next/link";
import { useSpeech } from "@/components/audio/useSpeech";
import type { ScenarioView } from "@/services/conversation";

type Difficulty = "beginner" | "intermediate" | "advanced";
interface Turn {
  role: "learner" | "tutor";
  content: string;
  pinyin?: string;
  english?: string;
  hint?: string;
}
interface Feedback {
  corrections: { original: string; improved: string; explanation: string; type: string }[];
  newVocabulary: { word: string; pinyin: string; meaning: string }[];
  usefulPhrases: { chinese: string; pinyin: string; english: string }[];
  overallComment: string;
}

export function ConversationRunner({
  scenarios,
  isLive,
}: {
  scenarios: ScenarioView[];
  isLive: boolean;
}) {
  const { supported, speak } = useSpeech();
  const [scenario, setScenario] = useState<ScenarioView | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [showScaffold, setShowScaffold] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);

  function start(s: ScenarioView) {
    setScenario(s);
    setFeedback(null);
    setError(null);
    setTurns([
      {
        role: "tutor",
        content: s.starterSimplified,
        pinyin: s.starterPinyin,
        english: s.starterEnglish,
      },
    ]);
  }

  async function send() {
    if (!scenario || !input.trim() || busy) return;
    setBusy(true);
    setError(null);
    const learnerTurn: Turn = { role: "learner", content: input.trim() };
    const history = turns.map((t) => ({ role: t.role, content: t.content }));
    const nextTurns = [...turns, learnerTurn];
    setTurns(nextTurns);
    setInput("");

    const res = await fetch("/api/conversation/reply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: scenario.slug,
        difficulty,
        history,
        learnerMessage: learnerTurn.content,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "The tutor couldn't respond.");
      return;
    }
    const { reply } = await res.json();
    setTurns([
      ...nextTurns,
      { role: "tutor", content: reply.reply, pinyin: reply.pinyin, english: reply.english, hint: reply.hint },
    ]);
  }

  async function getFeedback() {
    if (!scenario || busy) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/conversation/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: scenario.slug,
        difficulty,
        history: turns.map((t) => ({ role: t.role, content: t.content })),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Couldn't generate feedback.");
      return;
    }
    const { feedback } = await res.json();
    setFeedback(feedback);
  }

  // ---- Scenario picker ----
  if (!scenario) {
    return (
      <div className="space-y-4">
        {!isLive && (
          <div className="card border-[var(--warning)]">
            <p className="text-sm">
              ⚠︎ Running in <strong>offline practice mode</strong> (no API key set).
              Replies are canned. Set <code>ANTHROPIC_API_KEY</code> for a real AI
              tutor.
            </p>
          </div>
        )}
        <div className="grid gap-3">
          {scenarios.map((s) => (
            <button key={s.slug} className="card text-left hover:border-[var(--accent)]" onClick={() => start(s)}>
              <div className="flex justify-between items-center">
                <p className="font-semibold">{s.title}</p>
                <span className="pill">{s.track}</span>
              </div>
              <p className="text-sm text-[var(--muted)] mt-1">{s.description}</p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---- Chat ----
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="text-sm text-[var(--accent)]" onClick={() => setScenario(null)}>
          ← Scenarios
        </button>
        <div className="flex items-center gap-2">
          <select
            className="input py-1 text-sm w-auto"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <label className="text-xs text-[var(--muted)] flex items-center gap-1">
            <input type="checkbox" checked={showScaffold} onChange={(e) => setShowScaffold(e.target.checked)} />
            pinyin/EN
          </label>
        </div>
      </div>

      <div>
        <h2 className="font-semibold">{scenario.title}</h2>
        {scenario.goals.length > 0 && (
          <p className="text-xs text-[var(--muted)]">Goals: {scenario.goals.join(" · ")}</p>
        )}
      </div>

      <div className="space-y-2">
        {turns.map((t, i) => (
          <div
            key={i}
            className={`card ${t.role === "learner" ? "bg-[var(--surface-2)] ml-8" : "mr-8"}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="hanzi text-lg">{t.content}</p>
              {t.role === "tutor" && supported && (
                <button className="btn px-2 py-1 text-xs shrink-0" onClick={() => speak(t.content)}>
                  🔊
                </button>
              )}
            </div>
            {showScaffold && t.pinyin && (
              <p className="text-sm text-[var(--accent)]">{t.pinyin}</p>
            )}
            {showScaffold && t.english && (
              <p className="text-sm text-[var(--muted)]">{t.english}</p>
            )}
            {t.hint && (
              <p className="text-xs text-[var(--muted)] mt-1">💡 {t.hint}</p>
            )}
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex gap-2"
      >
        <input
          className="input"
          placeholder="用中文回答…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
        />
        <button className="btn btn-primary" disabled={busy || !input.trim()}>
          {busy ? "…" : "Send"}
        </button>
      </form>

      <div className="flex justify-between items-center">
        <button className="btn" onClick={getFeedback} disabled={busy || turns.length < 2}>
          Get feedback & save mistakes
        </button>
        <span className="text-xs text-[var(--muted)]">{isLive ? "Live AI tutor" : "Offline mode"}</span>
      </div>

      {feedback && (
        <div className="card space-y-3">
          <p className="font-semibold">Feedback</p>
          <p className="text-sm">{feedback.overallComment}</p>
          {feedback.corrections.length > 0 && (
            <div>
              <p className="text-sm font-medium">Corrections</p>
              <ul className="space-y-2 mt-1">
                {feedback.corrections.map((c, i) => (
                  <li key={i} className="text-sm">
                    <span className="line-through text-[var(--danger)]">{c.original}</span>{" → "}
                    <span className="hanzi text-[var(--success)]">{c.improved}</span>
                    <br />
                    <span className="text-[var(--muted)]">{c.explanation}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[var(--muted)] mt-2">
                These were saved to your mistake log and will surface in Review.
              </p>
            </div>
          )}
          {feedback.usefulPhrases.length > 0 && (
            <div>
              <p className="text-sm font-medium">Useful phrases</p>
              <ul className="text-sm mt-1 space-y-1">
                {feedback.usefulPhrases.map((p, i) => (
                  <li key={i}>
                    <span className="hanzi">{p.chinese}</span>{" "}
                    <span className="text-[var(--accent)]">{p.pinyin}</span>{" "}
                    <span className="text-[var(--muted)]">— {p.english}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/review" className="btn btn-primary inline-block">
            Review your mistakes →
          </Link>
        </div>
      )}
    </div>
  );
}
