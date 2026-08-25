// Adaptive difficulty (§20). Pure + deterministic so the SAME difficulty is
// chosen on the page and echoed back at grade time — the exercise set is rebuilt
// server-side for authoritative grading, so difficulty must be a stable input,
// never live-recomputed mid-session.

export type Difficulty = "supported" | "core" | "stretch";

export const DIFFICULTIES: Difficulty[] = ["supported", "core", "stretch"];

export function isDifficulty(x: unknown): x is Difficulty {
  return x === "supported" || x === "core" || x === "stretch";
}

export interface AbilitySignal {
  /** Total graded attempts across the relevant skills. */
  attempts: number;
  /** Rolling accuracy 0..100 across those skills. */
  accuracy: number;
}

// Thresholds with a wide "core" band so learners aren't whipsawed between modes.
// New learners (little data) stay on "core" until there's evidence either way.
const MIN_ATTEMPTS = 8;
const SUPPORTED_BELOW = 55;
const STRETCH_AT = 82;

/** Choose a difficulty tier from an ability signal. */
export function difficultyFor(signal: AbilitySignal): Difficulty {
  if (signal.attempts < MIN_ATTEMPTS) return "core";
  if (signal.accuracy < SUPPORTED_BELOW) return "supported";
  if (signal.accuracy >= STRETCH_AT) return "stretch";
  return "core";
}

export interface DifficultyMeta {
  label: string;
  blurb: string;
}

export const DIFFICULTY_META: Record<Difficulty, DifficultyMeta> = {
  supported: {
    label: "Supported",
    blurb:
      "More recognition and guided practice while you build confidence. Pinyin stays visible.",
  },
  core: {
    label: "Core",
    blurb: "A balanced mix of recognition and production.",
  },
  stretch: {
    label: "Stretch",
    blurb:
      "More production and translation — you're doing well, so we're pushing you.",
  },
};
