// Study-streak logic (§44). Pure so it can be tested without a clock or DB.

/** Days between two dates at UTC-date granularity. */
function dayDiff(a: Date, b: Date): number {
  const da = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const db = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((db - da) / 86_400_000);
}

export interface StreakResult {
  streak: number;
  /** Whether lastStudiedOn should be updated to `today`. */
  updated: boolean;
}

/**
 * Given the previous streak and last-studied date, compute today's streak:
 * same day → unchanged; consecutive day → +1; gap → reset to 1.
 */
export function nextStreak(
  prevStreak: number,
  lastStudiedOn: Date | null,
  today: Date = new Date(),
): StreakResult {
  if (!lastStudiedOn) return { streak: 1, updated: true };
  const diff = dayDiff(lastStudiedOn, today);
  if (diff <= 0) return { streak: Math.max(1, prevStreak), updated: false };
  if (diff === 1) return { streak: prevStreak + 1, updated: true };
  return { streak: 1, updated: true };
}

export interface StreakWithLongest extends StreakResult {
  longest: number;
}

/**
 * As `nextStreak`, but also carries the all-time longest streak forward so the
 * dashboard can show current + record without a separate query.
 */
export function nextStreakWithLongest(
  prevStreak: number,
  prevLongest: number,
  lastStudiedOn: Date | null,
  today: Date = new Date(),
): StreakWithLongest {
  const { streak, updated } = nextStreak(prevStreak, lastStudiedOn, today);
  return { streak, updated, longest: Math.max(prevLongest, streak) };
}
