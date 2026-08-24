// Audio provider abstraction (§16). The MVP ships a browser Web Speech provider;
// a FileAudioProvider (pre-generated/native clips) can be swapped in later
// WITHOUT changing call sites — the whole point of this interface.

export type PlaybackRate = "normal" | "slow";

export interface SpeakOptions {
  rate?: PlaybackRate;
  lang?: string; // defaults to zh-CN
}

export interface AudioProvider {
  /** Speak Chinese text. Resolves when playback finishes (or immediately if unsupported). */
  speak(text: string, opts?: SpeakOptions): Promise<void>;
  stop(): void;
  isSupported(): boolean;
}

// Rate multipliers for the Web Speech API. Slow is genuinely slow for beginner
// tone/word discrimination (§15 L1-L2).
export const RATE_VALUE: Record<PlaybackRate, number> = {
  normal: 0.95,
  slow: 0.6,
};

export const DEFAULT_LANG = "zh-CN";

/** Pick the best Chinese voice from the available list (pure, testable). */
export function pickChineseVoice<T extends { lang: string; name: string }>(
  voices: T[],
  lang = DEFAULT_LANG,
): T | null {
  if (voices.length === 0) return null;
  const norm = (s: string) => s.toLowerCase().replace("_", "-");
  // Exact zh-CN first, then any zh-*, then null.
  return (
    voices.find((v) => norm(v.lang) === norm(lang)) ??
    voices.find((v) => norm(v.lang).startsWith("zh")) ??
    null
  );
}
