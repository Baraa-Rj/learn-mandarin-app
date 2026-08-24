"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSfx } from "@/lib/audio/useSfx";
import { useGameFeedback } from "@/components/gamification/GamificationProvider";
import type { GameFeedback } from "@/domain/gamification/events";

// Client-side exercise shape (answers stripped server-side).
interface ClientExercise {
  id: string;
  kind: "mcq" | "fill_blank" | "word_order" | "translate";
  instruction: string;
  prompt?: string;
  promptPinyin?: string;
  choices?: string[];
  sentence?: string;
  english?: string;
  pinyin?: string;
  tokens?: string[];
  source?: string;
  direction?: "en2zh" | "zh2en";
}

type Feedback = { correct: boolean; expected: string } | null;

export function PracticeRunner({
  slug,
  exercises,
}: {
  slug: string;
  exercises: ClientExercise[];
}) {
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [order, setOrder] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [submitting, setSubmitting] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const sfx = useSfx();
  const { report } = useGameFeedback();

  const ex = exercises[index];
  const finished = !ex;
  useEffect(() => {
    if (finished) sfx.complete();
  }, [finished, sfx]);

  const remainingTokens = useMemo(() => {
    if (!ex?.tokens) return [];
    const used = [...order];
    return ex.tokens.filter((t) => {
      const i = used.indexOf(t);
      if (i >= 0) {
        used.splice(i, 1);
        return false;
      }
      return true;
    });
  }, [ex, order]);

  if (!ex) {
    return (
      <div className="card text-center py-10">
        <p className="text-lg font-semibold">Practice complete 🎉</p>
        <p className="text-[var(--muted)] mt-1">
          {score.correct}/{score.total} correct. Mistakes were saved to your
          review deck.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Link href="/review" className="btn btn-primary">
            Go to Review
          </Link>
          <Link href="/learn" className="btn">
            More lessons
          </Link>
        </div>
      </div>
    );
  }

  async function submit(value: string) {
    if (submitting || feedback) return;
    setSubmitting(true);
    const res = await fetch("/api/practice/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, exerciseId: ex.id, response: value }),
    });
    const data: { correct: boolean; expected: string; feedback?: GameFeedback } =
      await res.json();
    setSubmitting(false);
    setFeedback({ correct: data.correct, expected: data.expected });
    setScore((s) => ({
      correct: s.correct + (data.correct ? 1 : 0),
      total: s.total + 1,
    }));
    // Immediate answer sound, then the gamification layer celebrates any XP.
    if (data.correct) sfx.correct();
    else sfx.wrong();
    report(data.feedback);
  }

  function next() {
    setIndex((i) => i + 1);
    setResponse("");
    setOrder([]);
    setFeedback(null);
  }

  return (
    <div>
      <div className="flex justify-between text-sm text-[var(--muted)] mb-3">
        <span>
          Exercise {index + 1} / {exercises.length}
        </span>
        <span className="pill">{ex.kind.replace("_", " ")}</span>
      </div>

      <div className="card space-y-4">
        <p className="text-sm text-[var(--muted)]">{ex.instruction}</p>

        {/* Prompt */}
        {ex.kind === "mcq" && (
          <div className="text-center">
            <p className="hanzi text-3xl font-semibold">{ex.prompt}</p>
            {ex.promptPinyin && (
              <p className="text-[var(--accent)]">{ex.promptPinyin}</p>
            )}
          </div>
        )}
        {ex.kind === "fill_blank" && (
          <div>
            <p className="hanzi text-2xl">{ex.sentence}</p>
            <p className="text-sm text-[var(--muted)] mt-1">{ex.english}</p>
          </div>
        )}
        {ex.kind === "translate" && (
          <p className="text-lg">{ex.source}</p>
        )}
        {ex.kind === "word_order" && (
          <p className="text-sm text-[var(--muted)]">{ex.english}</p>
        )}

        {/* Inputs */}
        {ex.kind === "mcq" && ex.choices && (
          <div className="grid gap-2">
            {ex.choices.map((c, i) => (
              <button
                key={i}
                disabled={!!feedback}
                className="btn justify-start"
                onClick={() => submit(String(i))}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {(ex.kind === "fill_blank" || ex.kind === "translate") && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(response);
            }}
            className="flex gap-2"
          >
            <input
              className="input"
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              placeholder={ex.kind === "translate" ? "输入中文…" : "填空…"}
              disabled={!!feedback}
              autoFocus
            />
            <button className="btn btn-primary" disabled={!!feedback || !response}>
              Check
            </button>
          </form>
        )}

        {ex.kind === "word_order" && (
          <div className="space-y-3">
            <div className="min-h-[3rem] rounded-lg border border-[var(--border)] p-2 flex flex-wrap gap-2">
              {order.map((t, i) => (
                <button
                  key={i}
                  disabled={!!feedback}
                  className="btn"
                  onClick={() => setOrder((o) => o.filter((_, idx) => idx !== i))}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {remainingTokens.map((t, i) => (
                <button
                  key={i}
                  disabled={!!feedback}
                  className="btn btn-accent"
                  onClick={() => setOrder((o) => [...o, t])}
                >
                  {t}
                </button>
              ))}
            </div>
            <button
              className="btn btn-primary w-full"
              disabled={!!feedback || order.length === 0}
              onClick={() => submit(order.join(""))}
            >
              Check
            </button>
          </div>
        )}

        {/* Feedback */}
        {feedback && (
          <div
            className={`rounded-lg p-3 text-sm ${
              feedback.correct
                ? "bg-[var(--success)]/15 text-[var(--success)] answer-correct"
                : "bg-[var(--danger)]/15 text-[var(--danger)] answer-wrong"
            }`}
          >
            {feedback.correct ? (
              <p>✓ Correct!</p>
            ) : (
              <p>
                ✗ Not quite. Answer:{" "}
                <span className="hanzi font-semibold">{feedback.expected}</span>
                <br />
                <span className="text-[var(--muted)]">
                  Saved to your review deck so you&apos;ll see it again.
                </span>
              </p>
            )}
            <button className="btn mt-3" onClick={next}>
              Continue →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
