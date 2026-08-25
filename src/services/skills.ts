import { prisma } from "@/db/prisma";
import { skillScore } from "@/domain/profile/defaults";

const LABELS: Record<string, string> = {
  listening: "Listening",
  speaking: "Speaking",
  reading: "Reading",
  writing: "Writing",
  pronunciation: "Pronunciation",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  tones: "Tones",
  production: "Production",
};

/**
 * Record one attempt against a skill and recompute its rolling score. Creates
 * the skill row on demand (covers micro-skills like "third_tone"). Feeds the
 * weakness dashboard (§34) and adaptive planner (§31,§63).
 */
export async function recordSkillAttempt(
  userId: string,
  key: string,
  correct: boolean,
  category: "macro" | "micro" = "macro",
) {
  const existing = await prisma.skill.findUnique({
    where: { userId_key: { userId, key } },
  });

  const attempts = (existing?.attempts ?? 0) + 1;
  const correctCount = (existing?.correct ?? 0) + (correct ? 1 : 0);
  const score = skillScore(correctCount, attempts);

  if (existing) {
    return prisma.skill.update({
      where: { id: existing.id },
      data: { attempts, correct: correctCount, score },
    });
  }
  return prisma.skill.create({
    data: {
      userId,
      key,
      label: LABELS[key] ?? key,
      category,
      attempts,
      correct: correctCount,
      score,
    },
  });
}

export async function getSkills(userId: string) {
  return prisma.skill.findMany({
    where: { userId },
    orderBy: [{ category: "asc" }, { key: "asc" }],
  });
}
