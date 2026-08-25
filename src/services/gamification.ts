import { Prisma, type ReviewCard } from "@prisma/client";
import { State } from "ts-fsrs";
import { prisma } from "@/db/prisma";
import type { SrsCardState } from "@/domain/srs/scheduler";
import { levelForXp } from "@/domain/gamification/xp";
import { XP } from "@/domain/gamification/xp";
import { unlocksForLevel } from "@/domain/gamification/levels";
import {
  earnedAchievementKeys,
  achievementByKey,
  ACHIEVEMENTS,
  type AchievementStats,
} from "@/domain/gamification/achievements";
import {
  evaluateGoals,
  type DayStats,
  type GoalProgress,
} from "@/domain/gamification/goals";
import { dayKey, startOfLocalDay } from "@/domain/gamification/day";
import { nextStreakWithLongest } from "@/domain/progress/streak";
import { itemMastery, type Dimension } from "@/domain/mastery/mastery";
import {
  emptyFeedback,
  hasFeedback,
  type CompletedGoal,
  type GameFeedback,
  type UnlockedAchievement,
} from "@/domain/gamification/events";

function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

/** Map a ReviewCard row to its FSRS state (local copy to avoid a service cycle). */
function cardState(row: ReviewCard): SrsCardState {
  return {
    due: row.due,
    stability: row.stability,
    difficulty: row.difficulty,
    elapsedDays: row.elapsedDays,
    scheduledDays: row.scheduledDays,
    reps: row.reps,
    lapses: row.lapses,
    learningSteps: row.learningSteps,
    state: row.state,
    lastReview: row.lastReview,
  };
}

/**
 * Grant XP idempotently, with "best-amount-wins" upgrade. The (userId, source,
 * refId) uniqueness is the guard:
 *  - First time: record the event; if amount>0, add it to the XP total.
 *  - Same refId again with a HIGHER amount (e.g. a wrong attempt recorded 0, then
 *    a retry gets it right): upgrade the event and add only the delta. This makes
 *    the Mistake→Retry→Mastery loop reward the eventual correct answer once,
 *    while still capping XP at the legitimate maximum (no farming).
 *  - Same or lower amount: no-op.
 * amount may be 0 (a wrong attempt) — the event is still recorded so the action
 * counts toward daily-activity goals. Returns how much was actually awarded.
 */
export async function awardXp(
  userId: string,
  source: string,
  refId: string,
  amount: number,
  now: Date = new Date(),
): Promise<{ awarded: number }> {
  const day = dayKey(now);

  // Fast path — first-ever grant for this (source, refId). A batched atomic
  // transaction (not interactive) so heavy concurrent writes don't lock on
  // SQLite. A concurrent duplicate loses the unique race and is caught below.
  try {
    if (amount > 0) {
      await prisma.$transaction([
        prisma.xpEvent.create({ data: { userId, source, refId, amount, day } }),
        prisma.profile.update({ where: { userId }, data: { xp: { increment: amount } } }),
      ]);
    } else {
      await prisma.xpEvent.create({ data: { userId, source, refId, amount: 0, day } });
    }
    return { awarded: amount > 0 ? amount : 0 };
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    // Event already exists → fall through to the upgrade path.
  }

  // Upgrade path (rare: a wrong attempt recorded 0, now a correct retry). A
  // conditional updateMany (amount < new) means only ONE racing upgrade wins, so
  // the delta is applied exactly once without an interactive transaction.
  const existing = await prisma.xpEvent.findUnique({
    where: { userId_source_refId: { userId, source, refId } },
  });
  if (!existing || amount <= existing.amount) return { awarded: 0 };
  const delta = amount - existing.amount;
  const res = await prisma.xpEvent.updateMany({
    where: { id: existing.id, amount: { lt: amount } },
    data: { amount },
  });
  if (res.count === 0) return { awarded: 0 }; // lost the upgrade race
  await prisma.profile.update({ where: { userId }, data: { xp: { increment: delta } } });
  return { awarded: delta };
}

// ---- daily stats -----------------------------------------------------------

async function getDayStats(userId: string, now: Date): Promise<DayStats> {
  const day = dayKey(now);
  const start = startOfLocalDay(now);
  const [xpAgg, reviews, newWords, lessons, listening] = await Promise.all([
    prisma.xpEvent.aggregate({
      where: { userId, day },
      _sum: { amount: true },
    }),
    prisma.reviewHistory.count({
      where: { card: { userId }, reviewedAt: { gte: start } },
    }),
    prisma.reviewCard.count({
      where: {
        userId,
        itemType: "vocabulary",
        dimension: "recognition",
        createdAt: { gte: start },
      },
    }),
    prisma.xpEvent.count({ where: { userId, source: "introduce", day } }),
    prisma.xpEvent.count({ where: { userId, source: "listening", day } }),
  ]);
  return {
    xp: xpAgg._sum.amount ?? 0,
    reviews,
    newWords,
    lessons,
    listening,
  };
}

/** Award the completion bonus for any daily goal newly completed by this action. */
async function settleDailyGoals(
  userId: string,
  dailyMinutes: number,
  now: Date,
): Promise<CompletedGoal[]> {
  const stats = await getDayStats(userId, now);
  const goals = evaluateGoals(dailyMinutes, stats);
  const completed: CompletedGoal[] = [];
  const day = dayKey(now);
  for (const g of goals) {
    if (!g.done) continue;
    const { awarded } = await awardXp(userId, "daily_goal", `${day}:${g.key}`, XP.dailyGoalBonus, now);
    if (awarded > 0) completed.push({ key: g.key, label: g.label, icon: g.icon });
  }
  return completed;
}

// ---- achievements ----------------------------------------------------------

async function getAchievementStats(userId: string): Promise<AchievementStats> {
  const [
    lessonsCompleted,
    wordsLearned,
    pronunciationCount,
    listeningCount,
    reviewsTotal,
    profile,
    vocabRows,
  ] = await Promise.all([
    prisma.xpEvent.count({ where: { userId, source: "introduce" } }),
    prisma.reviewCard
      .findMany({
        where: { userId, itemType: "vocabulary", state: State.Review },
        select: { itemId: true },
        distinct: ["itemId"],
      })
      .then((r) => r.length),
    prisma.xpEvent.count({ where: { userId, source: "speak" } }),
    prisma.xpEvent.count({ where: { userId, source: "listening" } }),
    prisma.reviewHistory.count({ where: { card: { userId } } }),
    prisma.profile.findUnique({ where: { userId }, select: { longestStreak: true } }),
    prisma.reviewCard.findMany({ where: { userId, itemType: "vocabulary" } }),
  ]);

  // wordsMastered: aggregate each vocab item's cards across dimensions (§35).
  const byItem = new Map<string, Partial<Record<Dimension, SrsCardState>>>();
  for (const row of vocabRows) {
    const bucket = byItem.get(row.itemId) ?? {};
    bucket[row.dimension as Dimension] = cardState(row);
    byItem.set(row.itemId, bucket);
  }
  let wordsMastered = 0;
  for (const bucket of byItem.values()) {
    if (itemMastery(bucket).level === "mastered") wordsMastered++;
  }

  return {
    lessonsCompleted,
    wordsLearned,
    wordsMastered,
    pronunciationCount,
    listeningCount,
    reviewsTotal,
    longestStreak: profile?.longestStreak ?? 0,
  };
}

/** Unlock any newly-earned achievements and grant their XP. Idempotent. */
async function settleAchievements(userId: string, now: Date): Promise<UnlockedAchievement[]> {
  const [stats, existing] = await Promise.all([
    getAchievementStats(userId),
    prisma.userAchievement.findMany({ where: { userId }, select: { key: true } }),
  ]);
  const have = new Set(existing.map((e) => e.key));
  const earned = earnedAchievementKeys(stats).filter((k) => !have.has(k));

  const unlocked: UnlockedAchievement[] = [];
  for (const key of earned) {
    const def = achievementByKey(key);
    if (!def) continue;
    try {
      await prisma.userAchievement.create({ data: { userId, key } });
    } catch (e) {
      if (isUniqueViolation(e)) continue; // raced; already unlocked
      throw e;
    }
    if (def.xpReward > 0) {
      await awardXp(userId, "achievement", key, def.xpReward, now);
    }
    unlocked.push({
      key: def.key,
      name: def.name,
      icon: def.icon,
      description: def.description,
      xpReward: def.xpReward,
    });
  }
  return unlocked;
}

// ---- streak ----------------------------------------------------------------

/**
 * Mark that the learner studied today: roll the streak (+longest) forward and,
 * when it advances to a new day, grant the streak XP once. Replaces the old
 * touchStudyStreak with gamification awareness. Idempotent within a day.
 */
export async function markStudied(
  userId: string,
  now: Date = new Date(),
): Promise<{ streak: number; longest: number; advanced: boolean }> {
  const profile = await prisma.profile.findUnique({ where: { userId } });
  if (!profile) return { streak: 0, longest: 0, advanced: false };
  const { streak, longest, updated } = nextStreakWithLongest(
    profile.studyStreak,
    profile.longestStreak,
    profile.lastStudiedOn,
    now,
  );
  if (updated || longest !== profile.longestStreak) {
    await prisma.profile.update({
      where: { userId },
      data: {
        studyStreak: streak,
        longestStreak: longest,
        ...(updated ? { lastStudiedOn: now } : {}),
      },
    });
  }
  if (updated) {
    await awardXp(userId, "streak", `streak:${dayKey(now)}`, XP.streakAdvance, now);
  }
  return { streak, longest, advanced: updated };
}

// ---- the public entry point services call ----------------------------------

export interface ActivityOptions {
  /** Whether this activity counts as "studying today" (rolls the streak). */
  countsAsStudy?: boolean;
  now?: Date;
}

/**
 * Record a completed learning action and return everything the UI needs to
 * celebrate it. Orchestration order matters: base XP → streak → daily-goal
 * bonuses → achievements, then compute the level delta over the whole batch so a
 * single satisfying "+X XP" and at most one level-up modal are shown.
 */
export async function recordActivity(
  userId: string,
  source: string,
  refId: string,
  baseXp: number,
  opts: ActivityOptions = {},
): Promise<GameFeedback> {
  const now = opts.now ?? new Date();

  const before = await prisma.profile.findUnique({
    where: { userId },
    select: { xp: true, dailyMinutes: true },
  });
  if (!before) {
    const info = levelForXp(0);
    return emptyFeedback(0, info.level, info.title);
  }
  const startXp = before.xp;
  const startLevel = levelForXp(startXp).level;

  // 1) base XP for the action (idempotent; may be 0 for a wrong answer).
  await awardXp(userId, source, refId, baseXp, now);

  // 2) streak (only for genuine study actions).
  if (opts.countsAsStudy) await markStudied(userId, now);

  // 3) daily-goal completion bonuses (recompute stats after the XP above).
  const goalsCompleted = await settleDailyGoals(userId, before.dailyMinutes, now);

  // 4) achievements (their XP counts toward the final total/level).
  const achievements = await settleAchievements(userId, now);

  // Final totals over the whole batch.
  const after = await prisma.profile.findUnique({
    where: { userId },
    select: { xp: true },
  });
  const totalXp = after?.xp ?? startXp;
  const info = levelForXp(totalXp);
  const leveledUp = info.level > startLevel;

  return {
    xpAwarded: totalXp - startXp,
    totalXp,
    level: info.level,
    levelTitle: info.title,
    leveledUp,
    unlocks: leveledUp ? unlocksForLevel(info.level) : undefined,
    achievements,
    goalsCompleted,
  };
}

// ---- read models (dashboard / progress) ------------------------------------

export interface GamificationSummary {
  xp: number;
  level: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpForLevel: number;
  xpToNext: number;
  progress: number;
  streak: number;
  longestStreak: number;
  goals: GoalProgress[];
  goalsXp: DayStats;
  achievements: {
    key: string;
    name: string;
    description: string;
    icon: string;
    xpReward: number;
    unlocked: boolean;
    unlockedAt: Date | null;
  }[];
  achievementsUnlocked: number;
}

export async function getGamificationSummary(
  userId: string,
  now: Date = new Date(),
): Promise<GamificationSummary> {
  const [profile, stats, unlocked] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: { xp: true, studyStreak: true, longestStreak: true, dailyMinutes: true },
    }),
    getDayStats(userId, now),
    prisma.userAchievement.findMany({ where: { userId } }),
  ]);

  const xp = profile?.xp ?? 0;
  const info = levelForXp(xp);
  const unlockedMap = new Map(unlocked.map((u) => [u.key, u.unlockedAt]));

  return {
    xp,
    level: info.level,
    levelTitle: info.title,
    xpIntoLevel: info.xpIntoLevel,
    xpForLevel: info.xpForLevel,
    xpToNext: info.xpToNext,
    progress: info.progress,
    streak: profile?.studyStreak ?? 0,
    longestStreak: profile?.longestStreak ?? 0,
    goals: evaluateGoals(profile?.dailyMinutes ?? 20, stats),
    goalsXp: stats,
    achievements: ACHIEVEMENTS.map((a) => ({
      key: a.key,
      name: a.name,
      description: a.description,
      icon: a.icon,
      xpReward: a.xpReward,
      unlocked: unlockedMap.has(a.key),
      unlockedAt: unlockedMap.get(a.key) ?? null,
    })),
    achievementsUnlocked: unlocked.length,
  };
}

export { hasFeedback };
