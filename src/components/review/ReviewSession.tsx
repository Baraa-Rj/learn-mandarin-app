"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSfx } from "@/lib/audio/useSfx";
import { useGameFeedback } from "@/components/gamification/GamificationProvider";
import { SpeakButton } from "@/components/audio/SpeakButton";
import type { GameFeedback } from "@/domain/gamification/events";
import type { ReviewItemView } from "@/services/review";
import type { PinyinMode } from "@/domain/profile/types";

// Item types whose Chinese text can be spoken by TTS.
const SPEAKABLE = new Set(["vocabulary", "character", "listening", "sentence"]);

type Rating = "again" | "hard" | "good" | "easy";
const RATING_BUTTONS: { rating: Rating; label: string; cls: string }[] = [
  { rating: "again", label: "Again", cls: "bg-[var(--danger)] text-white" },
  { rating: "hard", label: "Hard", cls: "bg-[var(--warning)] text-white" },
  { rating: "good", label: "Good", cls: "bg-[var(--success)] text-white" },
  { rating: "easy", label: "Easy", cls: "bg-[var(--accent)] text-white" },
];

export function ReviewSession({
  initialItems,
  pinyinMode = "always",
}: {
  initialItems: ReviewItemView[];
  pinyinMode?: PinyinMode;
}) {
  const router = useRouter();
  const sfx = useSfx();
  const { report } = useGameFeedback();
  const [items] = useState(initialItems);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [grading, setGrading] = useState(false);
  const [done, setDone] = useState(0);

  const current = items[index];

  async function grade(rating: Rating) {
    if (!current || grading) return;
    setGrading(true);
    const res = await fetch("/api/review/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardId: current.cardId, rating }),
    });
    const data: { feedback?: GameFeedback } = await res
      .json()
      .catch(() => ({}));
    setGrading(false);
    // Soft acknowledgement tuned to the self-rating (never harsh on "again").
    if (rating === "again") sfx.wrong();
    else sfx.correct();
    report(data.feedback);
    const nextIndex = index + 1;
    if (nextIndex >= items.length) sfx.complete();
    setDone((d) => d + 1);
    setRevealed(false);
    setIndex(nextIndex);
  }

  if (!current) {
    return (
      <div className="card text-center py-10">
        <p className="text-lg font-semibold">Session complete 🎉</p>
        <p className="text-[var(--muted)] mt-1">
          You reviewed {done} card(s). Come back when more are due.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button className="btn" onClick={() => router.refresh()}>
            Check for more
          </button>
          <Link href="/learn" className="btn btn-primary">
            Learn something new
          </Link>
        </div>
      </div>
    );
  }

  // The Chinese text on this card and when it's safe to hear it (§16): if the
  // Chinese is the answer (recall), only after reveal; otherwise any time.
  const chineseText = SPEAKABLE.has(current.itemType)
    ? current.dimension === "recall"
      ? current.answer
      : current.prompt
    : null;
  const audioAfterReveal = current.dimension === "recall";

  const dimensionLabel =
    current.dimension === "recall"
      ? "Produce the Chinese"
      : current.dimension === "listening"
        ? "Listening"
        : current.dimension === "usage"
          ? "Grammar usage"
          : "Recognize";

  return (
    <div>
      <div className="flex items-center justify-between text-sm text-[var(--muted)] mb-3">
        <span>
          Card {index + 1} of {items.length}
        </span>
        <span className="pill">{dimensionLabel}</span>
      </div>

      <div className="card min-h-[220px] flex flex-col items-center justify-center text-center gap-3">
        <p className="hanzi text-4xl font-semibold">{current.prompt}</p>

        {/* Audio when the Chinese is the *prompt* (recognition/listening) —
            hearing it doesn't reveal the meaning answer (§16). */}
        {chineseText && !audioAfterReveal && <SpeakButton text={chineseText} />}

        {revealed ? (
          <div className="space-y-1 flex flex-col items-center">
            {current.pinyin &&
              current.dimension !== "recall" &&
              pinyinMode !== "never" && (
                <p className="text-[var(--accent)] text-lg">{current.pinyin}</p>
              )}
            <p className="text-xl">{current.answer}</p>
            {current.pinyin &&
              current.dimension === "recall" &&
              pinyinMode !== "never" && (
                <p className="text-[var(--accent)]">{current.pinyin}</p>
              )}
            {/* Audio when the Chinese is the *answer* (recall) — only now. */}
            {chineseText && audioAfterReveal && <SpeakButton text={chineseText} />}
          </div>
        ) : (
          <button className="btn" onClick={() => setRevealed(true)}>
            Show answer
          </button>
        )}
      </div>

      {revealed && (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {RATING_BUTTONS.map((b) => (
            <button
              key={b.rating}
              className={`btn ${b.cls} border-transparent`}
              disabled={grading}
              onClick={() => grade(b.rating)}
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-center text-xs text-[var(--muted)]">
        Rate honestly — the FSRS scheduler uses it to time your next review.
      </p>
    </div>
  );
}
