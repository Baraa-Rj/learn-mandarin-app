import { MACRO_SKILLS } from "./types";

/**
 * The default Skill rows created for every new learner. Pure + deterministic so
 * it can be unit-tested and reused by the seed and signup service.
 */
export function defaultSkills(): Array<{
  key: string;
  label: string;
  category: "macro" | "micro";
  score: number;
}> {
  return MACRO_SKILLS.map((s) => ({
    key: s.key,
    label: s.label,
    category: "macro" as const,
    score: 0,
  }));
}

/**
 * Recompute a skill's rolling score from attempt history. Uses a simple
 * accuracy-weighted estimate bounded to 0..100. Kept pure for testing; the
 * richer mastery model lives in src/domain/mastery (M4).
 */
export function skillScore(correct: number, attempts: number): number {
  if (attempts <= 0) return 0;
  const accuracy = correct / attempts;
  // Confidence grows with volume so a single lucky answer isn't "mastery" (§35).
  const confidence = Math.min(1, attempts / 20);
  return Math.round(accuracy * confidence * 100);
}
