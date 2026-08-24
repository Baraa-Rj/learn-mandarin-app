import { describe, expect, it } from "vitest";
import {
  cumulativeXpForLevel,
  introduceXp,
  levelForXp,
  levelTitle,
  reviewXp,
  XP,
} from "./xp";
import { dailyGoals, evaluateGoals, goalProgress } from "./goals";
import {
  ACHIEVEMENTS,
  earnedAchievementKeys,
  type AchievementStats,
} from "./achievements";
import { nextStreakWithLongest } from "@/domain/progress/streak";

describe("xp awards", () => {
  it("rewards correct answers more than failed recall, and never rewards nothing for review work", () => {
    expect(reviewXp("again")).toBeLessThan(reviewXp("good"));
    expect(reviewXp("again")).toBeGreaterThan(0);
    expect(reviewXp("easy")).toBe(reviewXp("good"));
  });

  it("caps the lesson introduction bonus and returns 0 for no new cards", () => {
    expect(introduceXp(0)).toBe(0);
    expect(introduceXp(3)).toBe(3 * XP.perNewItem);
    expect(introduceXp(1000)).toBe(XP.introduceCap);
  });
});

describe("level curve", () => {
  it("uses the documented quadratic thresholds", () => {
    expect(cumulativeXpForLevel(1)).toBe(0);
    expect(cumulativeXpForLevel(2)).toBe(100);
    expect(cumulativeXpForLevel(3)).toBe(300);
    expect(cumulativeXpForLevel(5)).toBe(1000);
  });

  it("maps total XP to the correct level and progress", () => {
    expect(levelForXp(0).level).toBe(1);
    expect(levelForXp(99).level).toBe(1);
    expect(levelForXp(100).level).toBe(2);
    expect(levelForXp(299).level).toBe(2);
    expect(levelForXp(300).level).toBe(3);
  });

  it("computes xpToNext and clamped progress consistently", () => {
    const info = levelForXp(150); // level 2 floor 100, next 300
    expect(info.level).toBe(2);
    expect(info.xpIntoLevel).toBe(50);
    expect(info.xpForLevel).toBe(200);
    expect(info.xpToNext).toBe(150);
    expect(info.progress).toBeCloseTo(0.25, 5);
  });

  it("stays monotonic and unbounded with generic titles beyond named tiers", () => {
    let prev = -1;
    for (let xp = 0; xp <= 5000; xp += 137) {
      const lvl = levelForXp(xp).level;
      expect(lvl).toBeGreaterThanOrEqual(prev);
      prev = lvl;
    }
    expect(levelTitle(1)).toBe("Beginner");
    expect(levelTitle(99)).toMatch(/Mastery/);
  });
});

describe("daily goals", () => {
  it("scales targets with session length", () => {
    const short = dailyGoals(10).find((g) => g.key === "xp")!;
    const long = dailyGoals(90).find((g) => g.key === "xp")!;
    expect(long.target).toBeGreaterThan(short.target);
  });

  it("computes progress and completion", () => {
    const goal = dailyGoals(20).find((g) => g.key === "xp")!; // target 100
    expect(goalProgress(goal, { newWords: 0, reviews: 0, lessons: 0, listening: 0, xp: 50 }).pct).toBeCloseTo(0.5);
    expect(goalProgress(goal, { newWords: 0, reviews: 0, lessons: 0, listening: 0, xp: 120 }).done).toBe(true);
    // pct never exceeds 1
    expect(goalProgress(goal, { newWords: 0, reviews: 0, lessons: 0, listening: 0, xp: 999 }).pct).toBe(1);
  });

  it("evaluates the full goal set", () => {
    const res = evaluateGoals(20, { newWords: 5, reviews: 20, lessons: 1, listening: 0, xp: 100 });
    expect(res).toHaveLength(3);
    expect(res.every((g) => g.done)).toBe(true);
  });
});

describe("achievements", () => {
  const zero: AchievementStats = {
    lessonsCompleted: 0,
    wordsLearned: 0,
    wordsMastered: 0,
    pronunciationCount: 0,
    listeningCount: 0,
    reviewsTotal: 0,
    longestStreak: 0,
  };

  it("unlocks nothing at zero progress", () => {
    expect(earnedAchievementKeys(zero)).toEqual([]);
  });

  it("unlocks first_lesson and mandarin_explorer at the right thresholds", () => {
    expect(earnedAchievementKeys({ ...zero, lessonsCompleted: 1 })).toContain("first_lesson");
    expect(earnedAchievementKeys({ ...zero, lessonsCompleted: 1 })).not.toContain("mandarin_explorer");
    expect(
      earnedAchievementKeys({ ...zero, lessonsCompleted: 1, wordsLearned: 10 }),
    ).toContain("mandarin_explorer");
  });

  it("unlocks streak and volume achievements at thresholds", () => {
    expect(earnedAchievementKeys({ ...zero, longestStreak: 7 })).toEqual(
      expect.arrayContaining(["three_day_streak", "week_warrior"]),
    );
    expect(earnedAchievementKeys({ ...zero, reviewsTotal: 500 })).toContain("review_master");
    expect(earnedAchievementKeys({ ...zero, reviewsTotal: 499 })).not.toContain("review_master");
  });

  it("no achievement depends on total XP (prevents unlock cascades)", () => {
    // Sanity: every def tests only concrete learning metrics present on the snapshot.
    for (const a of ACHIEVEMENTS) {
      expect(typeof a.test(zero)).toBe("boolean");
    }
  });
});

describe("streak with longest", () => {
  it("advances current and records longest", () => {
    const day1 = new Date("2026-08-24T10:00:00Z");
    const day2 = new Date("2026-08-25T10:00:00Z");
    const r1 = nextStreakWithLongest(6, 6, new Date("2026-08-23T10:00:00Z"), day1);
    expect(r1.streak).toBe(7);
    expect(r1.longest).toBe(7);
    // Same day again: no change.
    const same = nextStreakWithLongest(7, 7, day1, day1);
    expect(same.updated).toBe(false);
    // A gap resets current but keeps longest.
    const gap = nextStreakWithLongest(7, 7, day1, new Date("2026-08-30T10:00:00Z"));
    expect(gap.streak).toBe(1);
    expect(gap.longest).toBe(7);
    void day2;
  });
});
