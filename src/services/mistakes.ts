import { prisma } from "@/db/prisma";
import { ensureReviewCard, REVIEWABLE_ITEM_TYPES } from "./review";

export interface RecordMistakeInput {
  /**
   * Skill/category of the failure (§34): "tone" | "vocabulary" | "word_order" |
   * "production" | "comprehension" | "listening" | "recognition" | grammar slug.
   */
  type: string;
  /** The underlying learning item (§5,§6). Omit for item-less mistakes. */
  itemType?: string;
  itemId?: string;
  /** Tone target (1..4, 0 neutral) when type == "tone". */
  targetTone?: number;
  /**
   * Discriminator for mistakes NOT tied to a content row (e.g. a conversation
   * correction's improved text). Ignored as identity when an item is present.
   */
  pattern?: string;
  exampleWrong?: string;
  exampleRight?: string;
  source?: "exercise" | "conversation" | "writing";
}

// Severity escalates with repetition (§33,§34).
function severityFor(frequency: number): string {
  if (frequency >= 5) return "high";
  if (frequency >= 3) return "medium";
  return "low";
}

// The SRS dimension a mistake on each item type should resurface on (§35).
const DEFAULT_REVIEW_DIMENSION: Record<string, string> = {
  vocabulary: "recall",
  character: "recognition",
  grammar: "usage",
  sentence: "recall",
  listening: "listening",
};

/**
 * Record (or increment) a mistake, keyed on (skill, item, discriminator) so the
 * SAME word/tone failing the SAME way escalates in place, while different items
 * stay distinct weaknesses (§34). Repeated mistakes raise frequency + severity.
 */
export async function recordMistake(
  userId: string,
  input: RecordMistakeInput,
) {
  const itemType = input.itemType ?? "";
  const itemId = input.itemId ?? "";
  const pattern = input.pattern ?? "";

  const existing = await prisma.mistake.findUnique({
    where: {
      userId_type_itemType_itemId_pattern: {
        userId,
        type: input.type,
        itemType,
        itemId,
        pattern,
      },
    },
  });

  if (existing) {
    const frequency = existing.frequency + 1;
    return prisma.mistake.update({
      where: { id: existing.id },
      data: {
        frequency,
        severity: severityFor(frequency),
        resolved: false,
        targetTone: input.targetTone ?? existing.targetTone,
        exampleWrong: input.exampleWrong ?? existing.exampleWrong,
        exampleRight: input.exampleRight ?? existing.exampleRight,
      },
    });
  }

  return prisma.mistake.create({
    data: {
      userId,
      type: input.type,
      pattern,
      itemType,
      itemId,
      targetTone: input.targetTone ?? null,
      frequency: 1,
      severity: severityFor(1),
      source: input.source ?? "exercise",
      exampleWrong: input.exampleWrong ?? null,
      exampleRight: input.exampleRight ?? null,
    },
  });
}

export interface RecordMistakeWithReviewOptions {
  /** Override the SRS dimension the item resurfaces on. */
  reviewDimension?: string;
  /** Log the mistake but do not create a review card. */
  skipReview?: boolean;
}

/**
 * The shared mistake→review pipeline (§57). Records the mistake AND, when it is
 * attributable to a reviewable content row, ensures that item is in the FSRS
 * deck. Every surface (practice, listening, speaking, conversation) funnels
 * through here so the review loop is closed identically everywhere — no
 * per-surface reimplementation. Returns whether a review card was ensured.
 */
export async function recordMistakeWithReview(
  userId: string,
  input: RecordMistakeInput,
  opts: RecordMistakeWithReviewOptions = {},
): Promise<{ reviewed: boolean }> {
  await recordMistake(userId, input);

  const itemType = input.itemType ?? "";
  const itemId = input.itemId ?? "";
  if (
    !opts.skipReview &&
    itemType &&
    itemId &&
    REVIEWABLE_ITEM_TYPES.has(itemType)
  ) {
    const dimension =
      opts.reviewDimension ??
      DEFAULT_REVIEW_DIMENSION[itemType] ??
      "recognition";
    await ensureReviewCard(userId, itemType, itemId, dimension);
    return { reviewed: true };
  }
  return { reviewed: false };
}

/**
 * Mark the mistakes for a specific learning item resolved — the learner got it
 * right, so it is no longer an active weakness. Optionally narrow to one skill.
 */
export async function resolveMistakesForItem(
  userId: string,
  itemType: string,
  itemId: string,
  type?: string,
) {
  if (!itemType || !itemId) return;
  await prisma.mistake.updateMany({
    where: {
      userId,
      itemType,
      itemId,
      resolved: false,
      ...(type ? { type } : {}),
    },
    data: { resolved: true },
  });
}

export async function topMistakes(userId: string, limit = 5) {
  return prisma.mistake.findMany({
    where: { userId, resolved: false },
    orderBy: [{ severity: "desc" }, { frequency: "desc" }],
    take: limit,
  });
}

// ---- Weakness detection (§8,§34) -------------------------------------------
// Item-specific mistakes make it possible to answer "what exactly is weak?"
// rather than "which exercise kind failed?". These feed future adaptivity.

/** Weak learning items of a given type, most-frequent first. */
export async function weakItems(
  userId: string,
  itemType: string,
  limit = 10,
) {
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
