"use client";

import { useState } from "react";
import type { PinyinMode } from "@/domain/profile/types";
import { showScaffoldPinyin, pinyinToggleable } from "@/domain/pinyin/scaffold";

/**
 * Canonical scaffolding-pinyin renderer (§7). Always renders the Chinese; pinyin
 * visibility follows the learner's mode via the shared {@link showScaffoldPinyin}
 * logic — always shown, revealed on request, or never — gradually shifting the
 * learner toward reading characters directly. Used on learning surfaces (lesson
 * study) so the setting actually changes what the learner sees.
 */
export function PinyinText({
  hanzi,
  pinyin,
  mode,
  className = "",
  hanziClassName = "hanzi",
}: {
  hanzi: string;
  pinyin?: string;
  mode: PinyinMode;
  className?: string;
  hanziClassName?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const showPinyin = showScaffoldPinyin(mode, revealed);

  return (
    <span className={className}>
      <span className={hanziClassName}>{hanzi}</span>
      {pinyin && showPinyin && (
        <span className="text-[var(--accent)] ml-2 text-sm">{pinyin}</span>
      )}
      {pinyin && pinyinToggleable(mode) && !revealed && (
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
