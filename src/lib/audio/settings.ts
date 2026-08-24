// Sound preferences: shape, defaults, and localStorage persistence. Persistence
// is client-only (a device preference, not learning data) so it needs no DB.

export interface SoundSettings {
  /** Master switch — off silences EVERYTHING (respected globally). */
  master: boolean;
  /** Learning/pronunciation audio (TTS). */
  speech: boolean;
  /** UI + feedback sound effects. */
  sfx: boolean;
  /** 0..1 output volume applied to both speech and SFX. */
  volume: number;
}

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  master: true,
  speech: true,
  sfx: true,
  volume: 0.8,
};

const STORAGE_KEY = "mandarin.sound.v1";

export function loadSoundSettings(): SoundSettings {
  if (typeof window === "undefined") return DEFAULT_SOUND_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SOUND_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SoundSettings>;
    return {
      master: parsed.master ?? DEFAULT_SOUND_SETTINGS.master,
      speech: parsed.speech ?? DEFAULT_SOUND_SETTINGS.speech,
      sfx: parsed.sfx ?? DEFAULT_SOUND_SETTINGS.sfx,
      volume:
        typeof parsed.volume === "number"
          ? Math.min(1, Math.max(0, parsed.volume))
          : DEFAULT_SOUND_SETTINGS.volume,
    };
  } catch {
    return DEFAULT_SOUND_SETTINGS;
  }
}

export function saveSoundSettings(s: SoundSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Ignore quota / private-mode failures — audio still works this session.
  }
}

/** Effective gates derived from settings (used by the AudioService). */
export function speechEnabled(s: SoundSettings): boolean {
  return s.master && s.speech;
}
export function sfxEnabled(s: SoundSettings): boolean {
  return s.master && s.sfx;
}
