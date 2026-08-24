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
  const isMandarin = (v: T) => {
    const l = norm(v.lang);
    const n = v.name.toLowerCase();
    // Mandarin appears under several codes/names across platforms: "zh-CN" and
    // "zh-*" on Windows/macOS/Chrome, but "cmn" (and name "Chinese (Mandarin)")
    // via espeak-ng/speech-dispatcher on Linux. Recognize them all.
    return (
      l.startsWith("zh") ||
      l === "cmn" ||
      l.startsWith("cmn") ||
      n.includes("mandarin") ||
      n.includes("putonghua") ||
      // "Chinese (...)" but not specifically Cantonese/Hakka/Min.
      (n.includes("chinese") &&
        !n.includes("cantonese") &&
        !n.includes("hakka") &&
        !n.includes("yue") &&
        !n.includes("min nan"))
    );
  };
  // Prefer an exact requested match, then a simplified/CN variant, then any
  // Mandarin voice, then null (caller shows the honest fallback).
  return (
    voices.find((v) => norm(v.lang) === norm(lang)) ??
    voices.find((v) => isMandarin(v) && (norm(v.lang).includes("cn") || v.name.toLowerCase().includes("mandarin"))) ??
    voices.find(isMandarin) ??
    null
  );
}
