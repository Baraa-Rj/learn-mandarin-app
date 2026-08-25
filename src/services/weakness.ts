import { prisma } from "@/db/prisma";

// Weakness detection (§8,§34, Phase 2). Item-specific mistakes make it possible
// to answer "what exactly is weak?" rather than "which exercise kind failed?".
// These read-only aggregates feed the weakness-biased review queue, the tone
// practice selector, and the learner-facing weakness panel. This module imports
// only prisma, so both mistakes.ts and review.ts can depend on it without a
// cycle.

// A per-item weakness weight saturates at this many repeats of a mistake.
const WEAKNESS_SATURATION = 5;

/**
 * Per-item weakness weights in [0,1], keyed `${itemType}:${itemId}`, from the
 * unresolved mistake log. A single miss is a small nudge; repeated misses
 * saturate toward 1. Used to bias *what* the review queue surfaces first.
 */
export async function mistakeWeights(
  userId: string,
): Promise<Map<string, number>> {
  const rows = await prisma.mistake.findMany({
    where: { userId, resolved: false, NOT: { itemId: "" } },
    select: { itemType: true, itemId: true, frequency: true },
  });
  const weights = new Map<string, number>();
  for (const r of rows) {
    const key = `${r.itemType}:${r.itemId}`;
    const w = Math.min(1, r.frequency / WEAKNESS_SATURATION);
    weights.set(key, Math.max(weights.get(key) ?? 0, w));
  }
  return weights;
}

/** Weak learning items of a given type, most-frequent first. */
export async function weakItems(userId: string, itemType: string, limit = 10) {
  return prisma.mistake.findMany({
    where: { userId, resolved: false, itemType },
    orderBy: [{ severity: "desc" }, { frequency: "desc" }],
    take: limit,
  });
}

export interface ToneWeakness {
  tone: number;
  count: number;
}

/** Aggregate unresolved tone mistakes by target tone (which tones are weak?). */
export async function weakTones(userId: string): Promise<ToneWeakness[]> {
  const rows = await prisma.mistake.findMany({
    where: {
      userId,
      resolved: false,
      type: "tone",
      targetTone: { not: null },
    },
    select: { targetTone: true, frequency: true },
  });
  const byTone = new Map<number, number>();
  for (const r of rows) {
    const t = r.targetTone as number;
    byTone.set(t, (byTone.get(t) ?? 0) + r.frequency);
  }
  return [...byTone.entries()]
    .map(([tone, count]) => ({ tone, count }))
    .sort((a, b) => b.count - a.count);
}

export interface WeaknessItem {
  itemId: string;
  label: string;
  pinyin?: string;
  frequency: number;
  severity: string;
}

export interface WeaknessSummary {
  tones: ToneWeakness[];
  vocabulary: WeaknessItem[];
  characters: WeaknessItem[];
  totalUnresolved: number;
}

/**
 * A compact, learner-facing weakness snapshot: weak tones plus the top weak
 * vocabulary words and characters, resolved to their display labels. Intended
 * for a lightweight "your weak areas" panel — actionable, not an analytics
 * dashboard.
 */
export async function getWeaknessSummary(
  userId: string,
  perType = 6,
): Promise<WeaknessSummary> {
  const [tones, vocabMistakes, charMistakes, totalUnresolved] =
    await Promise.all([
      weakTones(userId),
      weakItems(userId, "vocabulary", perType),
      weakItems(userId, "character", perType),
      prisma.mistake.count({ where: { userId, resolved: false } }),
    ]);

  const vocabRows = await prisma.vocabulary.findMany({
    where: { id: { in: vocabMistakes.map((m) => m.itemId) } },
    select: { id: true, simplified: true, pinyin: true },
  });
  const charRows = await prisma.character.findMany({
    where: { id: { in: charMistakes.map((m) => m.itemId) } },
    select: { id: true, hanzi: true, pinyin: true },
  });
  const vocabById = new Map(vocabRows.map((v) => [v.id, v]));
  const charById = new Map(charRows.map((c) => [c.id, c]));

  const vocabulary: WeaknessItem[] = vocabMistakes
    .map((m): WeaknessItem | null => {
      const v = vocabById.get(m.itemId);
      if (!v) return null;
      return {
        itemId: m.itemId,
        label: v.simplified,
        pinyin: v.pinyin,
        frequency: m.frequency,
        severity: m.severity,
      };
    })
    .filter((x): x is WeaknessItem => x !== null);

  const characters: WeaknessItem[] = charMistakes
    .map((m): WeaknessItem | null => {
      const c = charById.get(m.itemId);
      if (!c) return null;
      return {
        itemId: m.itemId,
        label: c.hanzi,
        pinyin: c.pinyin,
        frequency: m.frequency,
        severity: m.severity,
      };
    })
    .filter((x): x is WeaknessItem => x !== null);

  return { tones, vocabulary, characters, totalUnresolved };
}
