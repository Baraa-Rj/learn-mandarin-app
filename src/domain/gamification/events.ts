// The gamification feedback payload returned by grading endpoints to the client.
// Pure/domain (no I/O) so client components can import the type freely. The
// service builds it; runners animate from it (float "+X XP", level-up modal,
// achievement + goal toasts) and play the matching restrained sound.

export interface UnlockedAchievement {
  key: string;
  name: string;
  icon: string;
  description: string;
  xpReward: number;
}

export interface CompletedGoal {
  key: string;
  label: string;
  icon: string;
}

export interface GameFeedback {
  /** Total XP added by this action (base + streak + goals + achievements). 0 = none. */
  xpAwarded: number;
  /** Learner's total XP after the action. */
  totalXp: number;
  /** Current level number + title after the action. */
  level: number;
  levelTitle: string;
  /** True if this action pushed them into a new level. */
  leveledUp: boolean;
  /** Unlock copy for the new level (present only when leveledUp). */
  unlocks?: string;
  /** Achievements unlocked by this action (usually empty). */
  achievements: UnlockedAchievement[];
  /** Daily goals completed by this action (usually empty). */
  goalsCompleted: CompletedGoal[];
}

/** A no-op feedback (nothing awarded) — used when an action is idempotent. */
export function emptyFeedback(totalXp: number, level: number, levelTitle: string): GameFeedback {
  return {
    xpAwarded: 0,
    totalXp,
    level,
    levelTitle,
    leveledUp: false,
    achievements: [],
    goalsCompleted: [],
  };
}

/** True when there's anything worth animating/sounding for. */
export function hasFeedback(f: GameFeedback): boolean {
  return (
    f.xpAwarded > 0 ||
    f.leveledUp ||
    f.achievements.length > 0 ||
    f.goalsCompleted.length > 0
  );
}
