"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_LANG,
  pickChineseVoice,
  RATE_VALUE,
  type PlaybackRate,
} from "@/domain/audio/types";

/**
 * Web Speech API TTS (§16). Client-only. Honestly degrades: if the browser has
 * no speech synthesis (or no Chinese voice), `supported`/`hasChineseVoice` are
 * false and callers show a fallback instead of pretending audio played.
 */
export function useSpeech() {
  // Voice is kept in state (never a render-time ref read) so components
  // re-render when the async voice list resolves.
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    // One-time browser-capability detection on mount; safe and intentional.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(true);
    const loadVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      setVoice(pickChineseVoice(voices));
    };
    loadVoice();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoice);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoice);
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
  }, []);

  const speak = useCallback(
    (text: string, rate: PlaybackRate = "normal") =>
      new Promise<void>((resolve) => {
        if (
          typeof window === "undefined" ||
          !("speechSynthesis" in window) ||
          !text
        ) {
          resolve();
          return;
        }
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = voice?.lang ?? DEFAULT_LANG;
        if (voice) u.voice = voice;
        u.rate = RATE_VALUE[rate];
        u.onend = () => {
          setSpeaking(false);
          resolve();
        };
        u.onerror = () => {
          setSpeaking(false);
          resolve();
        };
        setSpeaking(true);
        window.speechSynthesis.speak(u);
      }),
    [voice],
  );

  return {
    supported,
    hasChineseVoice: supported && voice !== null,
    speaking,
    speak,
    stop,
  };
}
