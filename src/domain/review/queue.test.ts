import { describe, expect, it } from "vitest";
import { State } from "ts-fsrs";
import {
  buildQueue,
  DEFAULT_QUEUE_OPTIONS,
  dueCards,
  newAllowance,
  prioritize,
  type QueueCard,
} from "./queue";

const NOW = new Date("2026-01-10T00:00:00Z");

function card(p: Partial<QueueCard>): QueueCard {
  return {
    id: Math.random().toString(36).slice(2),
    itemType: "vocabulary",
    itemId: "x",
    dimension: "recognition",
    state: State.Review,
    due: NOW,
    retrievability: 0.9,
    ...p,
  };
}

describe("dueCards", () => {
  it("excludes cards due in the future", () => {
    const cards = [
      card({ due: new Date("2026-01-09") }),
      card({ due: new Date("2026-01-20") }),
    ];
    expect(dueCards(cards, NOW)).toHaveLength(1);
  });
});

describe("prioritize", () => {
  it("puts relearning cards before review cards", () => {
    const review = card({ state: State.Review, retrievability: 0.5 });
    const relearn = card({ state: State.Relearning, retrievability: 0.95 });
    const ordered = prioritize([review, relearn]);
    expect(ordered[0]).toBe(relearn);
  });

  it("orders by lowest retrievability within the same state", () => {
    const a = card({ retrievability: 0.8 });
    const b = card({ retrievability: 0.3 });
    const ordered = prioritize([a, b]);
    expect(ordered[0]).toBe(b);
  });
});

describe("newAllowance (overload protection, §64)", () => {
  it("allows the full quota when there is no backlog", () => {
    expect(newAllowance(0, DEFAULT_QUEUE_OPTIONS)).toBe(DEFAULT_QUEUE_OPTIONS.maxNew);
  });

  it("returns zero new items when backlog is at/above threshold", () => {
    expect(newAllowance(DEFAULT_QUEUE_OPTIONS.backlogThreshold, DEFAULT_QUEUE_OPTIONS)).toBe(0);
    expect(newAllowance(999, DEFAULT_QUEUE_OPTIONS)).toBe(0);
  });

  it("scales down as backlog grows", () => {
    const small = newAllowance(10, DEFAULT_QUEUE_OPTIONS);
    const large = newAllowance(40, DEFAULT_QUEUE_OPTIONS);
    expect(large).toBeLessThan(small);
    expect(small).toBeLessThanOrEqual(DEFAULT_QUEUE_OPTIONS.maxNew);
  });
});

describe("buildQueue", () => {
  it("caps reviews and reports the deferred remainder (no 600-card dump)", () => {
    const cards = Array.from({ length: 200 }, (_, i) =>
      card({ due: new Date(NOW.getTime() - i * 1000), retrievability: i / 200 }),
    );
    const q = buildQueue(cards, NOW, { ...DEFAULT_QUEUE_OPTIONS, maxReviews: 60 });
    expect(q.reviews).toHaveLength(60);
    expect(q.deferred).toBe(140);
    expect(q.totalDue).toBe(200);
    expect(q.newAllowed).toBe(0); // huge backlog → recovery mode
  });

  it("surfaces new items when the deck is calm", () => {
    const q = buildQueue([card({ retrievability: 0.4 })], NOW);
    expect(q.reviews).toHaveLength(1);
    expect(q.deferred).toBe(0);
    expect(q.newAllowed).toBe(DEFAULT_QUEUE_OPTIONS.maxNew);
  });
});

describe("prioritize with weakness bias (Phase 2)", () => {
  it("surfaces a weak item ahead of an equally-due, equally-fresh strong item", () => {
    const strong = card({ id: "strong", itemId: "s", retrievability: 0.9 });
    const weak = card({ id: "weak", itemId: "w", retrievability: 0.9 });
    const weaknessOf = (c: QueueCard) => (c.itemId === "w" ? 1 : 0);
    const order = prioritize([strong, weak], weaknessOf).map((c) => c.id);
    expect(order[0]).toBe("weak");
  });

  it("does not let weakness override real forgetting urgency", () => {
    // A near-forgotten strong card still beats a barely-due weak card.
    const forgettingStrong = card({ id: "urgent", itemId: "s", retrievability: 0.3 });
    const freshWeak = card({ id: "weak", itemId: "w", retrievability: 0.95 });
    const weaknessOf = (c: QueueCard) => (c.itemId === "w" ? 1 : 0);
    const order = prioritize([freshWeak, forgettingStrong], weaknessOf).map((c) => c.id);
    expect(order[0]).toBe("urgent");
  });

  it("without a weakness lookup, ordering is unchanged", () => {
    const a = card({ id: "a", retrievability: 0.4 });
    const b = card({ id: "b", retrievability: 0.8 });
    expect(prioritize([b, a]).map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("buildQueue threads the weakness lookup", () => {
    const strong = card({ id: "strong", itemId: "s", retrievability: 0.9 });
    const weak = card({ id: "weak", itemId: "w", retrievability: 0.9 });
    const q = buildQueue([strong, weak], NOW, DEFAULT_QUEUE_OPTIONS, (c) =>
      c.itemId === "w" ? 1 : 0,
    );
    expect(q.reviews[0].id).toBe("weak");
  });
});
