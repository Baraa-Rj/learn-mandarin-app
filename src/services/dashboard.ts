import { prisma } from "@/db/prisma";
import { buildDailyPlan, type DailyPlan } from "@/domain/planner/planner";
import { MACRO_SKILLS } from "@/domain/profile/types";
import { nextStreak } from "@/domain/progress/streak";
import { overallLevel, fluencyStage } from "@/domain/progress/fluency";
import { topMistakes } from "./mistakes";

export interface Dashboard {
  name: string;
  dailyMinutes: number;
  reviewsDue: number;
  streak: number;
  overall: number;
  stage: string;
  plan: DailyPlan;
  weakest: { key: string; label: string; score: number }[];
  mistakes: { type: string; pattern: string; severity: string; frequency: number }[];
}

export async function assembleDashboard(userId: string): Promise<Dashboard> {
  const now = new Date();
  const [user, skills, reviewsDue] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, include: { profile: true } }),
    prisma.skill.findMany({ where: { userId } }),
    prisma.reviewCard.count({ where: { userId, due: { lte: now } } }),
  ]);
  if (!user?.profile) throw new Error("Profile missing");

  const skillScores = skills.map((s) => ({ key: s.key, score: s.score }));
  const macroScores = MACRO_SKILLS.map(
    (m) => skills.find((s) => s.key === m.key)?.score ?? 0,
  );
  const overall = overallLevel(macroScores);

  const plan = buildDailyPlan({
    minutes: user.profile.dailyMinutes,
    skills: skillScores,
    reviewsDue,
    goal: user.profile.learningGoal,
  });

  const weakest = MACRO_SKILLS.map((m) => ({
    key: m.key,
    label: m.label,
    score: skills.find((s) => s.key === m.key)?.score ?? 0,
  }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 3);

  const mistakes = (await topMistakes(userId, 4)).map((m) => ({
    type: m.type,
    pattern: m.pattern,
    severity: m.severity,
    frequency: m.frequency,
  }));

  return {
    name: user.name || "Learner",
    dailyMinutes: user.profile.dailyMinutes,
    reviewsDue,
    streak: user.profile.studyStreak,
    overall,
    stage: fluencyStage(overall).stage,
    plan,
    weakest,
    mistakes,
  };
}

/**
 * Mark that the learner studied today and roll the streak forward (§44).
 * Idempotent within a day. Called from study actions (grading a review).
 */
export async function touchStudyStreak(userId: string, now: Date = new Date()) {
  const profile = await prisma.profile.findUnique({ where: { userId } });
  if (!profile) return;
  const { streak, updated } = nextStreak(profile.studyStreak, profile.lastStudiedOn, now);
  if (!updated && streak === profile.studyStreak) return;
  await prisma.profile.update({
    where: { userId },
    data: { studyStreak: streak, lastStudiedOn: now },
  });
}
