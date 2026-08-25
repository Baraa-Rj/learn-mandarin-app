"use client";

import { useCallback, useMemo } from "react";
import { useSoundSettings } from "./SoundProvider";

// Subtle haptic feedback for meaningful touch interactions (§19). Uses the
// Vibration API (mobile/Android; iOS Safari ignores it, which is fine). Gated by
// the master sound switch so "silence everything" also means "no buzzing".
// Restrained: only for select, correct, wrong, and celebrations — never constant.

const PATTERNS: Record<string, number | number[]> = {
  select: 8,
  correct: [0, 14],
  wrong: [0, 22, 40, 22],
  success: [0, 12, 30, 24],
};

export function useHaptics() {
  const { settings } = useSoundSettings();

  const vibrate = useCallback(
    (pattern: number | number[]) => {
      if (!settings.master) return;
      if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
      try {
        navigator.vibrate(pattern);
      } catch {
        /* no-op */
      }
    },
    [settings.master],
  );

  return useMemo(
    () => ({
      select: () => vibrate(PATTERNS.select),
      correct: () => vibrate(PATTERNS.correct),
      wrong: () => vibrate(PATTERNS.wrong),
      success: () => vibrate(PATTERNS.success),
    }),
    [vibrate],
  );
}
