// XP + level curve. Pure and deterministic so it is fully unit-testable and the
// same numbers can be trusted on the server (authoritative) and echoed to the UI.
//
// Design principle (§ gamification): XP rewards MEANINGFUL learning, weighted by
// correctness. Wrong answers earn nothing; the act of spaced review earns a
// little; correct production earns the most. Idempotency (one grant per action)
// is enforced in the service via XpEvent uniqueness — not here.

export type ReviewRating = "again" | "hard" | "good" | "easy";

/** Fixed award amounts. Central table so tuning is one edit + one test. */
export const XP = {
  /** A correct practice exercise (mcq / fill / word-order / translate). */
  practiceCorrect: 10,
  /** A correct listening exercise. */
  listeningCorrect: 12,
  /** A correct speaking attempt (ASR match). */
  speakCorrect: 8,
  /** Per newly-introduced item (new vocabulary/character/grammar card). */
  perNewItem: 4,
  /** Cap on the introduction bonus for a single lesson. */
  introduceCap: 40,
  /** Bonus for completing a daily goal. */
  dailyGoalBonus: 20,
  /** Bonus for advancing the study streak (once per day). */
  streakAdvance: 10,
} as const;

/** XP for reviewing one card, by self-rating. Reviewing is core; correctness weights it. */
export function reviewXp(rating: ReviewRating): number {
  switch (rating) {
    case "again":
      return 2; // still did the spaced-repetition work; recall failed
    case "hard":
      return 6;
    case "good":
      return 8;
    case "easy":
      return 8;
  }
}

/** Introduction bonus for a lesson given how many NEW cards were created. */
export function introduceXp(newCards: number): number {
  if (newCards <= 0) return 0;
  return Math.min(newCards * XP.perNewItem, XP.introduceCap);
}

// ---- Levels ----------------------------------------------------------------

// Cumulative XP required to REACH a level: cum(L) = 50 * (L-1) * L.
// L1=0, L2=100, L3=300, L4=600, L5=1000, L6=1500, L7=2100 ... a smooth quadratic
// so early levels come quickly (motivation) and later ones take real study.
export function cumulativeXpForLevel(level: number): number {
  const L = Math.max(1, Math.floor(level));
  return 50 * (L - 1) * L;
}

// Named tiers. Beyond the list we keep leveling with a generic mastery title so
// progression is unbounded (§ "leveling meaningful" without a hard ceiling).
const LEVEL_TITLES = [
  "Beginner", // 1
  "Explorer", // 2
  "Conversational", // 3
  "Intermediate", // 4
  "Advanced", // 5
  "Fluent Learner", // 6
  "Proficient", // 7
  "Near-Native", // 8
] as const;

export function levelTitle(level: number): string {
  if (level <= LEVEL_TITLES.length) return LEVEL_TITLES[level - 1];
  return `Mastery ${level - LEVEL_TITLES.length}`;
}

export interface LevelInfo {
  level: number;
  title: string;
  /** Total XP the learner has. */
  totalXp: number;
  /** XP floor of the current level. */
  levelFloor: number;
  /** XP floor of the next level. */
  nextLevelFloor: number;
  /** XP accumulated inside the current level. */
  xpIntoLevel: number;
  /** Total XP span of the current level. */
  xpForLevel: number;
  /** XP still needed to reach the next level. */
  xpToNext: number;
  /** 0..1 progress through the current level. */
  progress: number;
}

/** Resolve total XP into a full level snapshot for display + level-up detection. */
export function levelForXp(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  // Invert the quadratic, then correct for float error with a tiny loop.
  let level = Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2);
  if (level < 1) level = 1;
  while (cumulativeXpForLevel(level + 1) <= xp) level++;
  while (level > 1 && cumulativeXpForLevel(level) > xp) level--;

  const levelFloor = cumulativeXpForLevel(level);
  const nextLevelFloor = cumulativeXpForLevel(level + 1);
  const xpForLevel = nextLevelFloor - levelFloor;
  const xpIntoLevel = xp - levelFloor;
  return {
    level,
    title: levelTitle(level),
    totalXp: xp,
    levelFloor,
    nextLevelFloor,
    xpIntoLevel,
    xpForLevel,
    xpToNext: nextLevelFloor - xp,
    progress: xpForLevel > 0 ? xpIntoLevel / xpForLevel : 0,
  };
}
