"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSpeech } from "@/components/audio/useSpeech";
import { useSfx } from "@/lib/audio/useSfx";
import { useHaptics } from "@/lib/audio/useHaptics";
import { useGameFeedback } from "@/components/gamification/GamificationProvider";
import { CountUp } from "@/components/gamification/CountUp";
import type { GameFeedback } from "@/domain/gamification/events";
import type { ListeningItemView } from "@/services/listening";

type Feedback = {
  correct: boolean;
  answer: string;
  simplified: string;
  pinyin: string;
} | null;

function EqBars() {
  return (
    <span className="eq" aria-hidden>
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

export function ListeningRunner({ items }: { items: ListeningItemView[] }) {
  const { supported, hasChineseVoice, speaking, speak } = useSpeech();
  const sfx = useSfx();
  const haptics = useHaptics();
  const { report } = useGameFeedback();

  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [plays, setPlays] = useState(0);
  const [attemptsThisQ, setAttemptsThisQ] = useState(0);
  const [totals, setTotals] = useState({ firstTryCorrect: 0, answered: 0 });
  const [sessionXp, setSessionXp] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const item = items[index];
  const finished = !item;

  useEffect(() => {
    if (finished) {
      sfx.complete();
      haptics.success();
    }
  }, [finished, sfx, haptics]);

  function play(rate: "normal" | "slow") {
    if (!item) return;
    setPlays((p) => p + 1);
    haptics.select();
    void speak(item.audioText, rate);
  }

  if (finished) {
    const accuracy =
      totals.answered > 0
        ? Math.round((totals.firstTryCorrect / totals.answered) * 100)
        : 0;
    return (
      <div className="card text-center py-8 enter-up">
        <div className="completion-emoji">🎧</div>
        <p className="text-xl font-bold mt-2">Listening session complete!</p>
        <div className="grid grid-cols-3 gap-2 mt-5">
          <div className="stat-tile">
            <p className="text-2xl font-bold text-[var(--success)]">
              +<CountUp value={sessionXp} />
            </p>
            <p className="text-xs text-[var(--muted)]">XP earned</p>
          </div>
          <div className="stat-tile">
            <p className="text-2xl font-bold">
              <CountUp value={accuracy} />%
            </p>
            <p className="text-xs text-[var(--muted)]">first-try accuracy</p>
          </div>
          <div className="stat-tile">
            <p className="text-2xl font-bold">{totals.answered}</p>
            <p className="text-xs text-[var(--muted)]">items</p>
          </div>
        </div>
        <p className="text-sm text-[var(--muted)] mt-4">
          Your listening skill was updated. Missed items are in your review deck.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/review" className="btn btn-primary">
            Go to Review →
          </Link>
          <Link href="/learn" className="btn">
            Keep learning
          </Link>
        </div>
      </div>
    );
  }

  async function submit(value: string) {
    if (feedback || submitting) return;
    setSubmitting(true);
    setSelected(value);
    const res = await fetch("/api/listen/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId: item.id, response: value }),
    });
    const data: NonNullable<Feedback> & { feedback?: GameFeedback } =
      await res.json();
    setSubmitting(false);
    setFeedback(data);

    const firstTry = attemptsThisQ === 0;
    setAttemptsThisQ((a) => a + 1);
    if (firstTry) {
      setTotals((t) => ({
        firstTryCorrect: t.firstTryCorrect + (data.correct ? 1 : 0),
        answered: t.answered + 1,
      }));
    }
    if (data.correct) {
      sfx.correct();
      haptics.correct();
      setSessionXp((x) => x + (data.feedback?.xpAwarded ?? 0));
    } else {
      sfx.wrong();
      haptics.wrong();
    }
    report(data.feedback);
  }

  function next() {
    setIndex((i) => i + 1);
    setTyped("");
    setFeedback(null);
    setSelected(null);
    setPlays(0);
    setAttemptsThisQ(0);
  }

  function retry() {
    setFeedback(null);
    setSelected(null);
    setTyped("");
    play("slow");
  }

  const progressPct = Math.round((index / items.length) * 100);

  return (
    <div>
      <div className="mb-3">
        <div className="flex justify-between text-sm text-[var(--muted)] mb-1">
          <span>
            Item {index + 1} / {items.length}
          </span>
          <span className="pill">Level {item.level}</span>
        </div>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${Math.max(2, progressPct)}%` }} />
        </div>
      </div>

      <div className="card space-y-4 enter-up" key={item.id}>
        <p className="text-sm text-[var(--muted)] text-center">{item.promptEnglish}</p>

        {/* Audio-first: a prominent orb that animates while playing */}
        <div className="flex flex-col items-center gap-3">
          {supported ? (
            <>
              <button
                className={`audio-orb ${speaking ? "playing" : ""}`}
                onClick={() => play("normal")}
                aria-label="Play audio"
                title="Play"
              >
                {speaking ? <EqBars /> : "▶︎"}
              </button>
              <div className="flex items-center gap-2">
                <button className="btn" onClick={() => play("normal")}>
                  🔊 Replay
                </button>
                <button className="btn" onClick={() => play("slow")}>
                  🐢 Slow
                </button>
                {plays > 0 && (
                  <span className="text-xs text-[var(--muted)]">
                    played {plays}×
                  </span>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--warning)] text-center">
              Your browser has no speech synthesis. The text is shown below as a
              fallback.
            </p>
          )}
        </div>
        {!supported && (
          <p className="text-center hanzi text-2xl">{item.audioText}</p>
        )}
        {supported && !hasChineseVoice && (
          <p className="text-center text-xs text-[var(--warning)]">
            No Chinese voice found — pronunciation may be inaccurate.
          </p>
        )}

        {/* Answer input */}
        {item.type === "type_what_you_heard" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(typed);
            }}
            className="flex gap-2"
          >
            <input
              className="input"
              placeholder="Type the pinyin you heard…"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={!!feedback}
            />
            <button className="btn btn-primary" disabled={!!feedback || !typed}>
              Check
            </button>
          </form>
        ) : (
          <div className="grid gap-2">
            {item.choices.map((c, i) => {
              let cls = "choice";
              let mark = "";
              if (feedback) {
                const isCorrect = c === feedback.answer;
                const isSelected = c === selected;
                if (isCorrect) {
                  cls = "choice choice-correct";
                  mark = "✓";
                } else if (isSelected) {
                  cls = "choice choice-wrong";
                  mark = "✗";
                } else {
                  cls = "choice choice-muted";
                }
              }
              return (
                <button
                  key={i}
                  className={cls}
                  disabled={!!feedback || submitting}
                  onClick={() => submit(c)}
                >
                  <span>{c}</span>
                  {mark && <span className="choice-mark">{mark}</span>}
                </button>
              );
            })}
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-lg p-3 text-sm ${
              feedback.correct
                ? "bg-[var(--success)]/15 text-[var(--success)] answer-correct"
                : "bg-[var(--danger)]/15 text-[var(--danger)] answer-wrong"
            }`}
          >
            <p className="font-semibold">
              {feedback.correct ? "✓ Correct!" : "Not quite."}
            </p>
            <p className="mt-1">
              You heard:{" "}
              <span className="hanzi font-semibold">{feedback.simplified}</span>{" "}
              <span className="text-[var(--accent)]">{feedback.pinyin}</span>
            </p>
            {!feedback.correct && (
              <p className="mt-1">
                Answer: <span className="font-semibold">{feedback.answer}</span>
              </p>
            )}
            <div className="mt-3 flex gap-2">
              {!feedback.correct && (
                <button className="btn" onClick={retry}>
                  🐢 Hear it & try again
                </button>
              )}
              <button
                className={`btn ${feedback.correct ? "btn-primary" : ""}`}
                onClick={next}
              >
                {index + 1 >= items.length ? "Finish" : "Continue"} →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
