import { State } from "ts-fsrs";
import type { SrsCardState } from "../srs/scheduler";

// Multi-dimensional mastery (§35). A word is not "learned" from one correct
// answer — strength requires success across several contexts (dimensions).

export const DIMENSIONS = [
  "recognition", // see 汉字 → know meaning
  "recall", // see meaning → produce word
  "listening", // hear → understand
  "production", // use in a sentence
  "usage", // correct in context/conversation
] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export type MasteryLevel =
  | "new"
  | "learning"
  | "familiar"
  | "strong"
  | "mastered";

// A card counts as "known" in its dimension once it has left the learning phase
// with meaningful stability.
const STRONG_STABILITY_DAYS = 21;

export function isDimensionKnown(card: SrsCardState): boolean {
  return (
    (card.state === State.Review || card.state === State.Relearning) &&
    card.reps > 0
  );
}

export function isDimensionStrong(card: SrsCardState): boolean {
  return (
    card.state === State.Review && card.stability >= STRONG_STABILITY_DAYS
  );
}

/**
 * Aggregate an item's mastery from its per-dimension cards. Requires breadth
 * (multiple dimensions) AND depth (stability) to reach the top levels, so a
 * single lucky answer never reads as "mastered".
 */
export function itemMastery(
  cardsByDimension: Partial<Record<Dimension, SrsCardState>>,
): { level: MasteryLevel; knownDimensions: number; strongDimensions: number } {
  const cards = Object.values(cardsByDimension).filter(
    (c): c is SrsCardState => Boolean(c),
  );

  if (cards.length === 0) {
    return { level: "new", knownDimensions: 0, strongDimensions: 0 };
  }

  const known = cards.filter(isDimensionKnown).length;
  const strong = cards.filter(isDimensionStrong).length;
  const anyReviewed = cards.some((c) => c.reps > 0);

  let level: MasteryLevel;
  if (strong >= 2 && known >= 3) level = "mastered";
  else if (known >= 2) level = "strong";
  else if (known >= 1) level = "familiar";
  else if (anyReviewed) level = "learning";
  else level = "new";

  return { level, knownDimensions: known, strongDimensions: strong };
}

/** Numeric 0..100 mastery score for progress rollups. */
export function masteryScore(level: MasteryLevel): number {
  switch (level) {
    case "new":
      return 0;
    case "learning":
      return 25;
    case "familiar":
      return 50;
    case "strong":
      return 75;
    case "mastered":
      return 100;
  }
}
