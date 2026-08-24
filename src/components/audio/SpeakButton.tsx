"use client";

import { useSpeech } from "./useSpeech";

/**
 * Playback controls for a Chinese phrase: normal speed, slow speed, and repeat
 * (§16). Shows an honest note when the browser lacks a Chinese TTS voice (§6).
 */
export function SpeakButton({ text }: { text: string }) {
  const { supported, hasChineseVoice, speaking, speak } = useSpeech();

  if (!supported) {
    return (
      <span className="text-xs text-[var(--muted)]">
        (Audio unavailable in this browser)
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        className="btn px-2 py-1 text-sm"
        onClick={() => speak(text, "normal")}
        aria-label="Play audio"
        title="Play"
      >
        {speaking ? "▶︎…" : "▶︎"} Play
      </button>
      <button
        type="button"
        className="btn px-2 py-1 text-sm"
        onClick={() => speak(text, "slow")}
        title="Play slowly"
      >
        🐢 Slow
      </button>
      {!hasChineseVoice && (
        <span className="text-xs text-[var(--warning)]" title="Uses a non-Chinese voice; pronunciation may be inaccurate.">
          ⚠︎ no zh voice
        </span>
      )}
    </span>
  );
}
