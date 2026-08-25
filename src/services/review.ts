import type { ReviewCard } from "@prisma/client";
import { prisma } from "@/db/prisma";
import {
  newCardState,
  review as applyReview,
  retrievability,
  type ReviewRating,
  type SrsCardState,
} from "@/domain/srs/scheduler";
import {
  buildQueue,
  DEFAULT_QUEUE_OPTIONS,
  type QueueCard,
} from "@/domain/review/queue";
import { mistakeWeights } from "./weakness";
import { reviewXp } from "@/domain/gamification/xp";
import { dayKey } from "@/domain/gamification/day";
import type { GameFeedback } from "@/domain/gamification/events";
import { recordActivity } from "./gamification";

// ---- DB row <-> SrsCardState ----------------------------------------------

export function toCardState(row: ReviewCard): SrsCardState {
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

function cardStatePatch(s: SrsCardState) {
  return {
    due: s.due,
    stability: s.stability,
    difficulty: s.difficulty,
    elapsedDays: s.elapsedDays,
    scheduledDays: s.scheduledDays,
    reps: s.reps,
    lapses: s.lapses,
    learningSteps: s.learningSteps,
    state: s.state,
    lastReview: s.lastReview,
  };
}

// ---- Queue -----------------------------------------------------------------

export interface ReviewItemView {
  cardId: string;
  itemType: string;
  dimension: string;
  prompt: string;
  answer: string;
  pinyin?: string;
}

/** Resolve a card's content into a promptable front/back for the review UI. */
async function resolveItemView(
  row: ReviewCard,
): Promise<ReviewItemView | null> {
  switch (row.itemType) {
    case "vocabulary": {
      const v = await prisma.vocabulary.findUnique({ where: { id: row.itemId } });
      if (!v) return null;
      const recall = row.dimension === "recall";
      return {
        cardId: row.id,
        itemType: row.itemType,
        dimension: row.dimension,
        // recall: English -> produce Chinese; recognition: Chinese -> meaning
        prompt: recall ? v.definition : v.simplified,
        answer: recall ? v.simplified : v.definition,
        pinyin: v.pinyin,
      };
    }
    case "character": {
      const c = await prisma.character.findUnique({ where: { id: row.itemId } });
      if (!c) return null;
      return {
        cardId: row.id,
        itemType: row.itemType,
        dimension: row.dimension,
        prompt: c.hanzi,
        answer: c.meaning,
        pinyin: c.pinyin,
      };
    }
    case "grammar": {
      const g = await prisma.grammarPoint.findUnique({ where: { id: row.itemId } });
      if (!g) return null;
      return {
        cardId: row.id,
        itemType: row.itemType,
        dimension: row.dimension,
        prompt: g.title,
        answer: g.summary,
      };
    }
    case "listening": {
      const l = await prisma.listeningExercise.findUnique({
        where: { id: row.itemId },
      });
      if (!l) return null;
      return {
        cardId: row.id,
        itemType: row.itemType,
        dimension: row.dimension,
        prompt: l.promptSimplified,
        answer: l.answer,
        pinyin: l.promptPinyin,
      };
    }
    case "sentence": {
      const s = await prisma.sentence.findUnique({ where: { id: row.itemId } });
      if (!s) return null;
      // English → produce the Chinese sentence (recall). Pinyin scaffolds it.
      return {
        cardId: row.id,
        itemType: row.itemType,
        dimension: row.dimension,
        prompt: s.english,
        answer: s.simplified,
        pinyin: s.pinyin,
      };
    }
    default:
      return null;
  }
}

export interface ReviewQueueResult {
  items: ReviewItemView[];
  totalDue: number;
  deferred: number;
  newAllowed: number;
}

export async function getReviewQueue(
  userId: string,
  now: Date = new Date(),
): Promise<ReviewQueueResult> {
  const [rows, weights] = await Promise.all([
    prisma.reviewCard.findMany({ where: { userId } }),
    mistakeWeights(userId),
  ]);

  const queueCards: QueueCard[] = rows.map((r) => ({
    id: r.id,
    itemType: r.itemType,
    itemId: r.itemId,
    dimension: r.dimension,
    state: r.state,
    due: r.due,
    retrievability: retrievability(toCardState(r), now),
  }));

  // Weakness decides *what* deserves extra priority among due cards; FSRS still
  // decides *when* cards are due (§2, Phase 2). The lookup nudges weak items up
  // the order without pulling not-yet-due cards forward.
  const built = buildQueue(queueCards, now, DEFAULT_QUEUE_OPTIONS, (card) =>
    weights.get(`${card.itemType}:${card.itemId}`) ?? 0,
  );
  const byId = new Map(rows.map((r) => [r.id, r]));

  const items: ReviewItemView[] = [];
  for (const qc of built.reviews) {
    const row = byId.get(qc.id);
    if (!row) continue;
    const view = await resolveItemView(row);
    if (view) items.push(view);
  }

  return {
    items,
    totalDue: built.totalDue,
    deferred: built.deferred,
    newAllowed: built.newAllowed,
  };
}

// ---- Grading ---------------------------------------------------------------

export async function gradeCard(
  userId: string,
  cardId: string,
  rating: ReviewRating,
  now: Date = new Date(),
): Promise<{ next: SrsCardState; feedback: GameFeedback }> {
  const row = await prisma.reviewCard.findFirst({
    where: { id: cardId, userId },
  });
  if (!row) throw new Error("Review card not found");

  const before = toCardState(row);
  const { next } = applyReview(before, rating, now);

  await prisma.$transaction([
    prisma.reviewCard.update({
      where: { id: row.id },
      data: cardStatePatch(next),
    }),
    prisma.reviewHistory.create({
      data: {
        cardId: row.id,
        rating: { again: 1, hard: 2, good: 3, easy: 4 }[rating],
        state: before.state,
        stability: next.stability,
        difficulty: next.difficulty,
        elapsedDays: next.elapsedDays,
        scheduledDays: next.scheduledDays,
        reviewedAt: now,
      },
    }),
  ]);

  // Reviewing counts as studying today. XP is granted once per card per day
  // (refId includes the day) so re-grading the same card can't farm XP; the
  // streak rolls forward inside recordActivity (§44).
  const feedback = await recordActivity(
    userId,
    "review",
    `${cardId}:${dayKey(now)}`,
    reviewXp(rating),
    { countsAsStudy: true, now },
  );

  return { next, feedback };
}

// Content types that resolve to a promptable review card (see resolveItemView).
// A mistake on any of these can safely enter the SRS deck; other item types are
// logged as mistakes only (no unrenderable cards).
export const REVIEWABLE_ITEM_TYPES = new Set([
  "vocabulary",
  "character",
  "grammar",
  "sentence",
  "listening",
]);

/**
 * The canonical way to put an (item, dimension) into the learner's SRS deck.
 * Idempotent; returns whether a new card was created. This is the single review
 * entry point — the lesson introducer, dictionary "add", and the mistake→review
 * pipeline all funnel through here so there is exactly one card-creation path
 * (§57), never three divergent copies.
 */
export async function ensureReviewCard(
  userId: string,
  itemType: string,
  itemId: string,
  dimension = "recognition",
): Promise<{ created: boolean }> {
  const existing = await prisma.reviewCard.findUnique({
    where: {
      userId_itemType_itemId_dimension: { userId, itemType, itemId, dimension },
    },
  });
  if (existing) return { created: false };
  const s = newCardState();
  await prisma.reviewCard.create({
    data: {
      userId,
      itemType,
      itemId,
      dimension,
      due: s.due,
      stability: s.stability,
      difficulty: s.difficulty,
      elapsedDays: s.elapsedDays,
      scheduledDays: s.scheduledDays,
      reps: s.reps,
      lapses: s.lapses,
      learningSteps: s.learningSteps,
      state: s.state,
      lastReview: s.lastReview,
    },
  });
  return { created: true };
}

/**
 * Add a single content item to the learner's review deck from the dictionary
 * (§50). Thin alias over {@link ensureReviewCard}.
 */
export async function addItemToReview(
  userId: string,
  itemType: string,
  itemId: string,
  dimension = "recognition",
): Promise<{ created: boolean }> {
  return ensureReviewCard(userId, itemType, itemId, dimension);
}
