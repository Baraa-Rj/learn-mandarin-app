"use client";

import { useCallback, useEffect, useMemo } from "react";
import { audioService } from "./audioService";
import type { SfxName } from "@/domain/audio/sfx";

/**
 * Feedback sound effects. Fire-and-forget; the service enforces the mute/volume
 * settings, so callers never check them. Restrained by design — use only for
 * meaningful moments (correct/incorrect/completion/level-up/achievement/goal).
 */
export function useSfx() {
  useEffect(() => {
    audioService.init();
  }, []);

  const play = useCallback((name: SfxName) => audioService.playSfx(name), []);

  return useMemo(
    () => ({
      play,
      correct: () => play("correct"),
      wrong: () => play("wrong"),
      complete: () => play("complete"),
      levelUp: () => play("levelUp"),
      achievement: () => play("achievement"),
      xp: () => play("xp"),
      goal: () => play("goal"),
      tap: () => play("tap"),
    }),
    [play],
  );
}
