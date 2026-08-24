"use client";

import { useState } from "react";
import type { PinyinMode } from "@/domain/profile/types";

/**
 * Pinyin scaffolding (§7). Renders the Chinese always; pinyin visibility follows
 * the learner's mode: always shown, revealed on click, or never — gradually
 * shifting the learner toward reading characters directly.
 */
export function PinyinText({
  hanzi,
  pinyin,
  mode,
  className = "",
}: {
  hanzi: string;
  pinyin?: string;
  mode: PinyinMode;
  className?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const showPinyin = mode === "always" || (mode === "on_request" && revealed);

  return (
    <span className={className}>
      <span className="hanzi">{hanzi}</span>
      {pinyin && showPinyin && (
        <span className="text-[var(--accent)] ml-2 text-sm">{pinyin}</span>
      )}
      {pinyin && mode === "on_request" && !revealed && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="ml-2 text-xs text-[var(--muted)] underline"
        >
          pinyin
        </button>
      )}
    </span>
  );
}
