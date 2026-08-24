"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import type { PlaybackRate } from "@/domain/audio/types";
import { audioService } from "@/lib/audio/audioService";

/**
 * Web Speech API TTS (§16), now backed by the shared {@link audioService} so
 * there is one voice loader, no overlapping speech, and one place to stop audio
 * on navigation. Same API as before — call sites are unchanged.
 *
 * Honestly degrades: if the browser has no speech synthesis (or no Chinese
 * voice), `supported`/`hasChineseVoice` are false and callers show a fallback
 * instead of pretending audio played.
 */
export function useSpeech() {
  const [, force] = useReducer((n: number) => n + 1, 0);
  // Per-hook speaking flag drives THIS button's indicator (the service tracks the
  // single real utterance; multiple buttons never light up at once).
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    audioService.init();
    // Re-render when the async voice list resolves (hasChineseVoice may change).
    return audioService.subscribe(force);
  }, []);

  const { supported, hasChineseVoice } = audioService.getState();

  const speak = useCallback(async (text: string, rate: PlaybackRate = "normal") => {
    setSpeaking(true);
    try {
      await audioService.speak(text, rate);
    } finally {
      setSpeaking(false);
    }
  }, []);

  const stop = useCallback(() => {
    audioService.stopSpeech();
    setSpeaking(false);
  }, []);

  return { supported, hasChineseVoice, speaking, speak, stop };
}
