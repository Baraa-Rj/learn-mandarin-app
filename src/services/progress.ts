import { State } from "ts-fsrs";
import { prisma } from "@/db/prisma";
import { MACRO_SKILLS } from "@/domain/profile/types";
import { overallLevel, fluencyStage } from "@/domain/progress/fluency";
import { topMistakes } from "./mistakes";

export interface ProgressView {
  overall: number;
  stage: string;
  ability: string;
  skills: { key: string; label: string; score: number }[];
  vocabularyKnown: number;
  charactersKnown: number;
  conversationMins: number;
  streak: number;
  mistakes: { type: string; pattern: string; severity: string; frequency: number }[];
}

/** Count distinct content items the learner has moved into the Review state. */
async function knownCount(userId: string, itemType: string): Promise<number> {
  const rows = await prisma.reviewCard.findMany({
    where: { userId, itemType, state: State.Review },
    select: { itemId: true },
    distinct: ["itemId"],
  });
  return rows.length;
}

export async function getProgress(userId: string): Promise<ProgressView> {
  const [user, skills, vocabularyKnown, charactersKnown, mistakes] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, include: { profile: true } }),
      prisma.skill.findMany({ where: { userId } }),
      knownCount(userId, "vocabulary"),
      knownCount(userId, "character"),
      topMistakes(userId, 6),
    ]);

  const macro = MACRO_SKILLS.map((m) => ({
    key: m.key,
    label: m.label,
    score: skills.find((s) => s.key === m.key)?.score ?? 0,
  }));
  const overall = overallLevel(macro.map((m) => m.score));
  const f = fluencyStage(overall);

  return {
    overall,
    stage: f.stage,
    ability: f.ability,
    skills: macro,
    vocabularyKnown,
    charactersKnown,
    conversationMins: user?.profile?.conversationMins ?? 0,
    streak: user?.profile?.studyStreak ?? 0,
    mistakes: mistakes.map((m) => ({
      type: m.type,
      pattern: m.pattern,
      severity: m.severity,
      frequency: m.frequency,
    })),
  };
}
