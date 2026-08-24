// Daily goals. Targets scale with the learner's chosen session length so they
// stay meaningful (a 10-min learner and a 90-min learner get different bars).
// Pure: given a stats snapshot for TODAY, compute progress. The service supplies
// the snapshot and awards the completion bonus idempotently.

export interface DayStats {
  /** New items introduced today. */
  newWords: number;
  /** Review cards graded today. */
  reviews: number;
  /** Lessons whose practice/introduction happened today. */
  lessons: number;
  /** Listening exercises completed today. */
  listening: number;
  /** XP earned today (all sources). */
  xp: number;
}

export type GoalMetric = keyof DayStats;

export interface DailyGoal {
  key: string;
  label: string;
  metric: GoalMetric;
  target: number;
  icon: string;
}

export interface GoalProgress extends DailyGoal {
  current: number;
  done: boolean;
  /** 0..1 clamped. */
  pct: number;
}

// Target multipliers keyed by daily session minutes. 20 min is the default.
const XP_TARGET: Record<number, number> = { 10: 50, 20: 100, 30: 150, 60: 250, 90: 350 };
const REVIEW_TARGET: Record<number, number> = { 10: 10, 20: 20, 30: 30, 60: 45, 90: 60 };

function pick(map: Record<number, number>, minutes: number, fallback: number): number {
  return map[minutes] ?? fallback;
}

/** The learner's daily goal set, scaled to their session length. */
export function dailyGoals(dailyMinutes: number): DailyGoal[] {
  return [
    {
      key: "xp",
      label: "Earn XP",
      metric: "xp",
      target: pick(XP_TARGET, dailyMinutes, 100),
      icon: "⚡",
    },
    {
      key: "reviews",
      label: "Review words",
      metric: "reviews",
      target: pick(REVIEW_TARGET, dailyMinutes, 20),
      icon: "🔁",
    },
    {
      key: "new_words",
      label: "Learn new words",
      metric: "newWords",
      target: dailyMinutes >= 60 ? 10 : 5,
      icon: "🌱",
    },
  ];
}

export function goalProgress(goal: DailyGoal, stats: DayStats): GoalProgress {
  const current = stats[goal.metric];
  const pct = goal.target > 0 ? Math.min(1, current / goal.target) : 1;
  return { ...goal, current, done: current >= goal.target, pct };
}

/** Progress for every daily goal. */
export function evaluateGoals(dailyMinutes: number, stats: DayStats): GoalProgress[] {
  return dailyGoals(dailyMinutes).map((g) => goalProgress(g, stats));
}
