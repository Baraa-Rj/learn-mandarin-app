"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSpeech } from "@/components/audio/useSpeech";
import { useSfx } from "@/lib/audio/useSfx";
import { useGameFeedback } from "@/components/gamification/GamificationProvider";
import type { GameFeedback } from "@/domain/gamification/events";
import type { ListeningItemView } from "@/services/listening";

type Feedback = {
  correct: boolean;
  answer: string;
  simplified: string;
  pinyin: string;
} | null;

export function ListeningRunner({ items }: { items: ListeningItemView[] }) {
  const { supported, hasChineseVoice, speaking, speak } = useSpeech();
  const sfx = useSfx();
  const { report } = useGameFeedback();
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const item = items[index];
  const finished = !item;
  useEffect(() => {
    if (finished) sfx.complete();
  }, [finished, sfx]);

  if (!item) {
    return (
      <div className="card text-center py-10">
        <p className="text-lg font-semibold">Listening session complete 🎧</p>
        <p className="text-[var(--muted)] mt-1">
          {score.correct}/{score.total} correct. Your listening skill was updated.
        </p>
        <Link href="/learn" className="btn btn-primary mt-4 inline-block">
          Keep learning
        </Link>
      </div>
    );
  }

  async function submit(value: string) {
    if (feedback) return;
    const res = await fetch("/api/listen/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exerciseId: item.id, response: value }),
    });
    const data: Feedback & { feedback?: GameFeedback } = await res.json();
    setFeedback(data);
    setScore((s) => ({
      correct: s.correct + (data?.correct ? 1 : 0),
      total: s.total + 1,
    }));
    if (data?.correct) sfx.correct();
    else sfx.wrong();
    report(data?.feedback);
  }

  function next() {
    setIndex((i) => i + 1);
    setTyped("");
    setFeedback(null);
  }

  return (
    <div>
      <div className="flex justify-between text-sm text-[var(--muted)] mb-3">
        <span>
          Item {index + 1} / {items.length}
        </span>
        <span className="pill">Level {item.level}</span>
      </div>

      <div className="card space-y-4">
        <p className="text-sm text-[var(--muted)]">{item.promptEnglish}</p>

        {/* Audio-first: play before revealing text */}
        <div className="flex items-center justify-center gap-2">
          {supported ? (
            <>
              <button
                className="btn btn-primary"
                onClick={() => speak(item.audioText, "normal")}
              >
                {speaking ? "🔊…" : "🔊 Play"}
              </button>
              <button
                className="btn"
                onClick={() => speak(item.audioText, "slow")}
              >
                🐢 Slow
              </button>
            </>
          ) : (
            <p className="text-sm text-[var(--warning)]">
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
            {item.choices.map((c, i) => (
              <button
                key={i}
                className="btn justify-start"
                disabled={!!feedback}
                onClick={() => submit(c)}
              >
                {c}
              </button>
            ))}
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
            <p>
              {feedback.correct ? "✓ Correct!" : "✗ Not quite."} You heard:{" "}
              <span className="hanzi font-semibold">{feedback.simplified}</span>{" "}
              <span className="text-[var(--accent)]">{feedback.pinyin}</span>
            </p>
            {!feedback.correct && <p className="mt-1">Answer: {feedback.answer}</p>}
            <button className="btn mt-3" onClick={next}>
              Continue →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
