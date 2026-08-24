// Sound-effect specifications as PURE DATA. The client AudioService synthesizes
// these with the WebAudio API (oscillators) — no audio files, so there is nothing
// to download (works offline, no CSP/asset issues) and the design is deterministic
// and testable. Kept short and restrained: audio reinforces feedback, it does not
// nag (§ "do not add annoying sounds everywhere").

export type SfxName =
  | "correct"
  | "wrong"
  | "complete"
  | "levelUp"
  | "achievement"
  | "xp"
  | "goal"
  | "tap";

export interface Tone {
  /** Frequency in Hz. */
  freq: number;
  /** Start offset from the sound's beginning, in seconds. */
  start: number;
  /** Duration in seconds. */
  duration: number;
  /** Oscillator waveform. */
  type: OscillatorType;
  /** Peak gain 0..1 (before the master volume multiplier). */
  gain: number;
}

export interface SoundSpec {
  tones: Tone[];
}

const t = (
  freq: number,
  start: number,
  duration: number,
  gain = 0.18,
  type: OscillatorType = "sine",
): Tone => ({ freq, start, duration, gain, type });

// Musical-ish, brief. Pleasant rising thirds for success; a soft low blip for
// wrong (never harsh — the learner isn't being punished).
export const SFX: Record<SfxName, SoundSpec> = {
  // Rising perfect fifth — crisp, positive.
  correct: { tones: [t(660, 0, 0.09), t(990, 0.08, 0.12)] },
  // Gentle low two-note fall. Soft triangle so it reads as "not quite", not "buzz".
  wrong: { tones: [t(300, 0, 0.11, 0.14, "triangle"), t(240, 0.1, 0.14, 0.14, "triangle")] },
  // Three-note major arpeggio for finishing a session.
  complete: { tones: [t(523, 0, 0.1), t(659, 0.09, 0.1), t(784, 0.18, 0.18)] },
  // Bright four-note fanfare for level up (a touch more prominent).
  levelUp: {
    tones: [t(523, 0, 0.1, 0.2), t(659, 0.09, 0.1, 0.2), t(784, 0.18, 0.1, 0.2), t(1047, 0.27, 0.24, 0.22)],
  },
  // Sparkly two-note shimmer for achievements.
  achievement: { tones: [t(880, 0, 0.09, 0.18), t(1319, 0.08, 0.2, 0.2)] },
  // Tiny high tick when XP floats up.
  xp: { tones: [t(1175, 0, 0.06, 0.12)] },
  // Warm rising pair for completing a daily goal.
  goal: { tones: [t(587, 0, 0.1, 0.18), t(880, 0.09, 0.18, 0.2)] },
  // Very short, quiet UI tick.
  tap: { tones: [t(440, 0, 0.04, 0.08)] },
};

/** Total wall-clock length of a sound in seconds (for scheduling/cleanup). */
export function soundDuration(spec: SoundSpec): number {
  return spec.tones.reduce((max, tone) => Math.max(max, tone.start + tone.duration), 0);
}
