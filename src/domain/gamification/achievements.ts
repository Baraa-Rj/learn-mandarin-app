// Achievements. Pure definitions + a pure evaluator over a metrics snapshot.
// The service persists unlocks (UserAchievement) and grants the XP reward once.
// Thresholds are based on CONCRETE learning metrics — never on total XP — so
// unlocking one achievement can never cascade into unlocking another.

export interface AchievementDef {
  key: string;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
  /** True when the metrics snapshot meets this achievement's threshold. */
  test: (m: AchievementStats) => boolean;
}

export interface AchievementStats {
  lessonsCompleted: number;
  wordsLearned: number; // distinct vocab moved into review
  wordsMastered: number; // mastered across dimensions
  pronunciationCount: number;
  listeningCount: number;
  reviewsTotal: number;
  longestStreak: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    key: "first_lesson",
    name: "First Lesson",
    description: "Complete your first lesson.",
    icon: "🎯",
    xpReward: 20,
    test: (m) => m.lessonsCompleted >= 1,
  },
  {
    key: "speaking_starter",
    name: "Speaking Starter",
    description: "Complete your first pronunciation exercise.",
    icon: "🗣️",
    xpReward: 20,
    test: (m) => m.pronunciationCount >= 1,
  },
  {
    key: "mandarin_explorer",
    name: "Mandarin Explorer",
    description: "Complete your first major milestone: a lesson and 10 words.",
    icon: "🇨🇳",
    xpReward: 40,
    test: (m) => m.lessonsCompleted >= 1 && m.wordsLearned >= 10,
  },
  {
    key: "three_day_streak",
    name: "Getting the Habit",
    description: "Maintain a 3-day study streak.",
    icon: "📅",
    xpReward: 20,
    test: (m) => m.longestStreak >= 3,
  },
  {
    key: "word_collector",
    name: "Word Collector",
    description: "Learn 25 words.",
    icon: "📖",
    xpReward: 30,
    test: (m) => m.wordsLearned >= 25,
  },
  {
    key: "week_warrior",
    name: "Week Warrior",
    description: "Maintain a 7-day study streak.",
    icon: "🔥",
    xpReward: 50,
    test: (m) => m.longestStreak >= 7,
  },
  {
    key: "vocabulary_builder",
    name: "Vocabulary Builder",
    description: "Learn 100 words.",
    icon: "📚",
    xpReward: 100,
    test: (m) => m.wordsLearned >= 100,
  },
  {
    key: "mastery_10",
    name: "Deep Roots",
    description: "Master 10 words across multiple skills.",
    icon: "🌳",
    xpReward: 60,
    test: (m) => m.wordsMastered >= 10,
  },
  {
    key: "listening_pro",
    name: "Listening Pro",
    description: "Complete 50 listening exercises.",
    icon: "👂",
    xpReward: 60,
    test: (m) => m.listeningCount >= 50,
  },
  {
    key: "review_master",
    name: "Review Master",
    description: "Complete 500 reviews.",
    icon: "🧠",
    xpReward: 120,
    test: (m) => m.reviewsTotal >= 500,
  },
];

const BY_KEY = new Map(ACHIEVEMENTS.map((a) => [a.key, a]));

export function achievementByKey(key: string): AchievementDef | undefined {
  return BY_KEY.get(key);
}

/**
 * Keys of every achievement whose threshold is currently met. The service
 * subtracts already-unlocked keys to find NEW unlocks.
 */
export function earnedAchievementKeys(stats: AchievementStats): string[] {
  return ACHIEVEMENTS.filter((a) => a.test(stats)).map((a) => a.key);
}
