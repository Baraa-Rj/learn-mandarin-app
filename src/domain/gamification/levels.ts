// What each level "unlocks". These are motivational / challenge features and
// framing — NOT gates on essential educational functionality (that stays open at
// every level, per the brief). The copy is data so the dashboard renders it.

export interface LevelUnlock {
  level: number;
  title: string;
  /** Short, learner-facing description of what opens up at this level. */
  unlocks: string;
}

export const LEVEL_UNLOCKS: LevelUnlock[] = [
  { level: 1, title: "Beginner", unlocks: "Pinyin, tones, and your first words." },
  { level: 2, title: "Explorer", unlocks: "Listening challenges and the Word Collector goal." },
  { level: 3, title: "Conversational", unlocks: "AI conversation practice and sentence building." },
  { level: 4, title: "Intermediate", unlocks: "Faster review targets and harder listening levels." },
  { level: 5, title: "Advanced", unlocks: "Native-speed listening and business scenarios." },
  { level: 6, title: "Fluent Learner", unlocks: "Extended daily goals and mastery tracking." },
  { level: 7, title: "Proficient", unlocks: "Long-form reading and nuanced grammar drills." },
  { level: 8, title: "Near-Native", unlocks: "Idioms, register, and cultural nuance." },
];

/** The unlock copy for a given level (or a generic line beyond the named tiers). */
export function unlocksForLevel(level: number): string {
  const found = LEVEL_UNLOCKS.find((u) => u.level === level);
  return found?.unlocks ?? "Deeper mastery challenges and refinements.";
}
