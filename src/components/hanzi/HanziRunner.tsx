"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SpeakButton } from "@/components/audio/SpeakButton";
import { useSfx } from "@/lib/audio/useSfx";
import { useHaptics } from "@/lib/audio/useHaptics";
import { useGameFeedback } from "@/components/gamification/GamificationProvider";
import { CountUp } from "@/components/gamification/CountUp";
import type { HanziStep } from "@/domain/hanzi/types";
import type { GameFeedback } from "@/domain/gamification/events";

type Feedback = { correct: boolean; expected: string } | null;

export function HanziRunner({ steps }: { steps: HanziStep[] }) {
  const sfx = useSfx();
  const haptics = useHaptics();
  const { report } = useGameFeedback();

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [attemptsThisStep, setAttemptsThisStep] = useState(0);
  const [totals, setTotals] = useState({ firstTryCorrect: 0, answered: 0 });
  const [sessionXp, setSessionXp] = useState(0);

  const step = steps[index];
  const finished = !step;

  useEffect(() => {
    if (finished) {
      sfx.complete();
      haptics.success();
    }
  }, [finished, sfx, haptics]);

  if (finished) {
    const accuracy =
      totals.answered > 0
        ? Math.round((totals.firstTryCorrect / totals.answered) * 100)
        : 0;
    return (
      <div className="card text-center py-8 enter-up">
        <div className="completion-emoji">汉</div>
        <p className="text-xl font-bold mt-2">Character session complete!</p>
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
            <p className="text-xs text-[var(--muted)]">drills</p>
          </div>
        </div>
        <p className="text-sm text-[var(--muted)] mt-4">
          These characters are in your review deck now — spaced repetition will
          bring them back so they stick.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/review" className="btn btn-primary">
            Go to Review →
          </Link>
          <Link href="/hanzi" className="btn">
            Another set
          </Link>
        </div>
      </div>
    );
  }

  async function grade(
    charId: string,
    drillType: "recognize" | "produce" | "build",
    response: string,
  ) {
    if (submitting || feedback) return;
    setSubmitting(true);
    const res = await fetch("/api/hanzi/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ charId, drillType, response }),
    });
    const data: { correct: boolean; expected: string; feedback?: GameFeedback } =
      await res.json();
    setSubmitting(false);
    setFeedback({ correct: data.correct, expected: data.expected });

    const firstTry = attemptsThisStep === 0;
    setAttemptsThisStep((a) => a + 1);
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
    setFeedback(null);
    setSelected(null);
    setPicked([]);
    setAttemptsThisStep(0);
  }

  function retry() {
    setFeedback(null);
    setSelected(null);
    setPicked([]);
  }

  const progressPct = Math.round((index / steps.length) * 100);

  return (
    <div>
      <div className="mb-3">
        <div className="flex justify-between text-sm text-[var(--muted)] mb-1">
          <span>
            Step {index + 1} / {steps.length}
          </span>
          <span className="pill">
            {step.kind === "study"
              ? "Learn"
              : step.kind === "recognize"
                ? "Recognize"
                : step.kind === "produce"
                  ? "Recall"
                  : "Build"}
          </span>
        </div>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${Math.max(2, progressPct)}%` }} />
        </div>
      </div>

      {/* STUDY */}
      {step.kind === "study" && (
        <div className="card space-y-4 enter-up text-center" key={`s-${index}`}>
          <div>
            <p className="hanzi text-6xl font-bold leading-none">{step.char.hanzi}</p>
            <p className="text-[var(--accent)] text-lg mt-2">{step.char.pinyin}</p>
            <p className="text-[var(--muted)]">{step.char.meaning}</p>
            <div className="mt-2 flex justify-center">
              <SpeakButton text={step.char.hanzi} />
            </div>
          </div>

          <div className="text-left">
            <p className="label">Made of</p>
            <div className="flex flex-wrap gap-2">
              {step.char.components.map((c, i) => (
                <span
                  key={i}
                  className="rounded-lg bg-[var(--surface-2)] px-3 py-2 text-sm"
                >
                  <span className="hanzi text-lg mr-1">{c.comp}</span>
                  {c.gloss && <span className="text-[var(--muted)]">{c.gloss}</span>}
                </span>
              ))}
            </div>
            {step.char.components.length >= 2 && (
              <p className="text-xs text-[var(--muted)] mt-2">
                💡 Tip: invent a quick story linking{" "}
                {step.char.components.map((c) => c.comp).join(" + ")} to “
                {step.char.meaning}”. Your own story sticks best.
              </p>
            )}
          </div>

          {step.char.words.length > 0 && (
            <div className="text-left">
              <p className="label">Appears in</p>
              <div className="flex flex-wrap gap-2">
                {step.char.words.map((w, i) => (
                  <span key={i} className="pill">
                    <span className="hanzi">{w}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <button className="btn btn-primary w-full" onClick={next}>
            Got it →
          </button>
        </div>
      )}

      {/* RECOGNIZE — character → meaning */}
      {step.kind === "recognize" && (
        <div className="card space-y-4 enter-up" key={`r-${index}`}>
          <div className="text-center">
            <p className="hanzi text-5xl font-bold">{step.hanzi}</p>
            <div className="mt-2 flex justify-center">
              <SpeakButton text={step.hanzi} />
            </div>
            <p className="text-sm text-[var(--muted)] mt-2">What does it mean?</p>
          </div>
          <div className="grid gap-2">
            {step.choices.map((c, i) => {
              let cls = "choice";
              let mark = "";
              if (feedback) {
                if (c === feedback.expected) {
                  cls = "choice choice-correct";
                  mark = "✓";
                } else if (c === selected) {
                  cls = "choice choice-wrong";
                  mark = "✗";
                } else cls = "choice choice-muted";
              }
              return (
                <button
                  key={i}
                  className={cls}
                  disabled={!!feedback || submitting}
                  onClick={() => {
                    setSelected(c);
                    haptics.select();
                    grade(step.charId, "recognize", c);
                  }}
                >
                  <span>{c}</span>
                  {mark && <span className="choice-mark">{mark}</span>}
                </button>
              );
            })}
          </div>
          <DrillFeedback feedback={feedback} onRetry={retry} onNext={next} last={index + 1 >= steps.length} />
        </div>
      )}

      {/* PRODUCE — meaning → character */}
      {step.kind === "produce" && (
        <div className="card space-y-4 enter-up" key={`p-${index}`}>
          <div className="text-center">
            <p className="text-lg font-semibold">{step.meaning}</p>
            <p className="text-[var(--accent)]">{step.pinyin}</p>
            <p className="text-sm text-[var(--muted)] mt-1">Pick the character</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {step.choices.map((c, i) => {
              let cls = "choice justify-center";
              if (feedback) {
                if (c === feedback.expected) cls = "choice choice-correct justify-center";
                else if (c === selected) cls = "choice choice-wrong justify-center";
                else cls = "choice choice-muted justify-center";
              }
              return (
                <button
                  key={i}
                  className={cls}
                  disabled={!!feedback || submitting}
                  onClick={() => {
                    setSelected(c);
                    haptics.select();
                    grade(step.charId, "produce", c);
                  }}
                >
                  <span className="hanzi text-3xl">{c}</span>
                </button>
              );
            })}
          </div>
          <DrillFeedback feedback={feedback} onRetry={retry} onNext={next} last={index + 1 >= steps.length} />
        </div>
      )}

      {/* BUILD — pick the components */}
      {step.kind === "build" && (
        <div className="card space-y-4 enter-up" key={`b-${index}`}>
          <div className="text-center">
            <p className="hanzi text-5xl font-bold">{step.hanzi}</p>
            <p className="text-[var(--muted)] mt-1">{step.meaning}</p>
            <p className="text-sm text-[var(--muted)] mt-2">
              Tap the {step.count} parts that build this character
            </p>
          </div>

          <div className="min-h-[3rem] rounded-lg border border-[var(--border)] p-2 flex flex-wrap gap-2 justify-center">
            {picked.map((tk, i) => (
              <button
                key={i}
                disabled={!!feedback}
                className="btn token"
                onClick={() => setPicked((p) => p.filter((_, idx) => idx !== i))}
              >
                <span className="hanzi text-xl">{tk}</span>
              </button>
            ))}
            {picked.length === 0 && (
              <span className="text-xs text-[var(--muted)] self-center">
                your selection…
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            {step.tokens
              .filter((tk) => !picked.includes(tk))
              .map((tk, i) => (
                <button
                  key={i}
                  disabled={!!feedback}
                  className="btn btn-accent"
                  onClick={() => {
                    haptics.select();
                    setPicked((p) => [...p, tk]);
                  }}
                >
                  <span className="hanzi text-xl">{tk}</span>
                </button>
              ))}
          </div>

          {!feedback && (
            <button
              className="btn btn-primary w-full"
              disabled={picked.length === 0 || submitting}
              onClick={() => grade(step.charId, "build", picked.join(","))}
            >
              Check
            </button>
          )}
          <DrillFeedback feedback={feedback} onRetry={retry} onNext={next} last={index + 1 >= steps.length} />
        </div>
      )}
    </div>
  );
}

function DrillFeedback({
  feedback,
  onRetry,
  onNext,
  last,
}: {
  feedback: Feedback;
  onRetry: () => void;
  onNext: () => void;
  last: boolean;
}) {
  if (!feedback) return null;
  return (
    <div
      className={`rounded-lg p-3 text-sm ${
        feedback.correct
          ? "bg-[var(--success)]/15 text-[var(--success)] answer-correct"
          : "bg-[var(--danger)]/15 text-[var(--danger)] answer-wrong"
      }`}
    >
      {feedback.correct ? (
        <p className="font-semibold">✓ Correct!</p>
      ) : (
        <p>
          <span className="font-semibold">Not quite.</span> Answer:{" "}
          <span className="hanzi font-semibold">{feedback.expected}</span>
        </p>
      )}
      <div className="mt-3 flex gap-2">
        {!feedback.correct && (
          <button className="btn" onClick={onRetry}>
            ↻ Try again
          </button>
        )}
        <button className={`btn ${feedback.correct ? "btn-primary" : ""}`} onClick={onNext}>
          {last ? "Finish" : "Continue"} →
        </button>
      </div>
    </div>
  );
}
