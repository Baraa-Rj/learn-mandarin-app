import { prisma } from "@/db/prisma";

/**
 * Export everything a learner owns as portable JSON (§48). The learner owns
 * their data; this is the take-it-with-you dump — profile, skills, review
 * cards + history, and the mistake log.
 */
export async function exportUserData(userId: string) {
  const [profile, skills, cards, mistakes] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.skill.findMany({ where: { userId } }),
    prisma.reviewCard.findMany({
      where: { userId },
      include: { histories: { orderBy: { reviewedAt: "asc" } } },
    }),
    prisma.mistake.findMany({ where: { userId } }),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    schema: "learn-mandarin-export/v1",
    profile,
    skills,
    reviewCards: cards.map((c) => ({
      itemType: c.itemType,
      itemId: c.itemId,
      dimension: c.dimension,
      due: c.due,
      stability: c.stability,
      difficulty: c.difficulty,
      reps: c.reps,
      lapses: c.lapses,
      state: c.state,
      history: c.histories.map((h) => ({
        rating: h.rating,
        reviewedAt: h.reviewedAt,
        stability: h.stability,
      })),
    })),
    mistakes: mistakes.map((m) => ({
      type: m.type,
      pattern: m.pattern,
      frequency: m.frequency,
      severity: m.severity,
      source: m.source,
      resolved: m.resolved,
    })),
  };
}
