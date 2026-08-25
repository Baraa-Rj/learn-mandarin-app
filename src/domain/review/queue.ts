import { State } from "ts-fsrs";

// Unified review queue with overload protection (§32,§64). Pure functions over
// lightweight card summaries so they are fully unit-testable.

export interface QueueCard {
  id: string;
  itemType: string;
  itemId: string;
  dimension: string;
  state: number; // State enum
  due: Date;
  /** Estimated recall probability now (lower = more urgent). */
  retrievability: number;
}

export interface QueueOptions {
  /** Hard cap on reviews surfaced in one session. */
  maxReviews: number;
  /** Cap on brand-new items introduced per day. */
  maxNew: number;
  /** When the due backlog exceeds this, throttle new items (recovery mode). */
  backlogThreshold: number;
}

export const DEFAULT_QUEUE_OPTIONS: QueueOptions = {
  maxReviews: 60,
  maxNew: 15,
  backlogThreshold: 50,
};

/** Cards due at or before `now`. */
export function dueCards(cards: QueueCard[], now: Date): QueueCard[] {
  return cards.filter((c) => c.due.getTime() <= now.getTime());
}

/**
 * A per-card weakness weight in [0,1] (0 = no known weakness, 1 = maximally
 * weak). Weakness comes from the mistake log — it decides *what* deserves extra
 * priority, NOT *when* a card is due (FSRS owns scheduling). Phase 2.
 */
export type WeaknessLookup = (card: QueueCard) => number;

// How much a maximally-weak item may jump the queue, in retrievability-equivalent
// units. Deliberately modest: urgency (a near-forgotten card) still dominates, so
// weakness is a nudge among due cards, never a reschedule and never a takeover
// that traps the learner drilling the same failures.
const WEAK_BOOST = 0.2;

/**
 * Order due cards by urgency: lapsed/relearning first (they're fragile), then by
 * lowest retrievability (closest to being forgotten), then oldest due. An
 * optional weakness lookup gives weak items a modest priority nudge within that
 * order — it never pulls a not-yet-due card forward (that stays FSRS's job).
 */
export function prioritize(
  cards: QueueCard[],
  weaknessOf?: WeaknessLookup,
): QueueCard[] {
  const rank = (c: QueueCard) =>
    c.state === State.Relearning ? 0 : c.state === State.Learning ? 1 : 2;
  const score = (c: QueueCard) =>
    c.retrievability - (weaknessOf ? WEAK_BOOST * weaknessOf(c) : 0);
  return [...cards].sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    const sa = score(a);
    const sb = score(b);
    if (sa !== sb) return sa - sb;
    return a.due.getTime() - b.due.getTime();
  });
}

/**
 * How many new items to introduce given the current backlog. Protects the
 * learner from a growing pile: as the due backlog rises past the threshold,
 * new-item allowance scales down to zero rather than compounding the debt.
 */
export function newAllowance(dueBacklog: number, opts: QueueOptions): number {
  if (dueBacklog <= 0) return opts.maxNew;
  if (dueBacklog >= opts.backlogThreshold) return 0;
  const ratio = 1 - dueBacklog / opts.backlogThreshold;
  return Math.max(0, Math.round(opts.maxNew * ratio));
}

export interface BuiltQueue {
  reviews: QueueCard[];
  /** Due cards beyond the session cap, deliberately deferred to protect load. */
  deferred: number;
  /** How many new items may be introduced today. */
  newAllowed: number;
  totalDue: number;
}

/**
 * Build a sustainable session: prioritized, capped reviews plus a backlog-aware
 * new-item allowance. Never dumps "600 reviews due" on the learner (§64).
 */
export function buildQueue(
  cards: QueueCard[],
  now: Date,
  opts: QueueOptions = DEFAULT_QUEUE_OPTIONS,
  weaknessOf?: WeaknessLookup,
): BuiltQueue {
  const due = prioritize(dueCards(cards, now), weaknessOf);
  const reviews = due.slice(0, opts.maxReviews);
  return {
    reviews,
    deferred: Math.max(0, due.length - reviews.length),
    newAllowed: newAllowance(due.length, opts),
    totalDue: due.length,
  };
}
