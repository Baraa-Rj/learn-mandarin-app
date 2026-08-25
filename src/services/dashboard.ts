import { prisma } from "@/db/prisma";
import { buildDailyPlan, type DailyPlan } from "@/domain/planner/planner";
import { MACRO_SKILLS } from "@/domain/profile/types";
import { overallLevel, fluencyStage } from "@/domain/progress/fluency";
import { topMistakes } from "./mistakes";
import { getGamificationSummary, type GamificationSummary } from "./gamification";
import { getLearningPath } from "./path";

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
  game: GamificationSummary;
  continueLesson: { slug: string; title: string } | null;
  lessonsCompleted: number;
  lessonsTotal: number;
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

  const [mistakesRaw, game, path] = await Promise.all([
    topMistakes(userId, 4),
    getGamificationSummary(userId),
    getLearningPath(userId),
  ]);
  const mistakes = mistakesRaw.map((m) => ({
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
    game,
    continueLesson: path?.next ?? null,
    lessonsCompleted: path?.completed ?? 0,
    lessonsTotal: path?.total ?? 0,
  };
}
