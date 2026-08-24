import { describe, expect, it } from "vitest";
import { itemMastery, masteryScore } from "./mastery";
import { newCardState, review, type SrsCardState } from "../srs/scheduler";
import type { Dimension } from "./mastery";

const T0 = new Date("2026-01-01T00:00:00Z");

/** Mature a card to Review state via repeated Good reviews. */
function matured(): SrsCardState {
  let c = newCardState(T0);
  let now = T0;
  for (let i = 0; i < 6; i++) {
    c = review(c, "good", now).next;
    now = new Date(c.due.getTime());
  }
  return c;
}

describe("itemMastery", () => {
  it("is 'new' with no cards", () => {
    expect(itemMastery({}).level).toBe("new");
  });

  it("is 'learning' when a card exists but hasn't left the learning phase", () => {
    const c = newCardState(T0);
    const reviewed = review(c, "again", T0).next; // still Learning
    expect(itemMastery({ recognition: reviewed }).level).toBe("learning");
  });

  it("does NOT mark 'mastered' from a single strong dimension (§35)", () => {
    const strong = matured();
    const result = itemMastery({ recognition: strong });
    expect(result.level).not.toBe("mastered");
  });

  it("reaches 'mastered' only with breadth + depth across dimensions", () => {
    const dims: Dimension[] = ["recognition", "recall", "listening"];
    const cards = Object.fromEntries(dims.map((d) => [d, matured()]));
    const result = itemMastery(cards);
    expect(result.knownDimensions).toBeGreaterThanOrEqual(3);
    expect(result.strongDimensions).toBeGreaterThanOrEqual(2);
    expect(result.level).toBe("mastered");
  });
});

describe("masteryScore", () => {
  it("maps levels to a 0..100 scale monotonically", () => {
    expect(masteryScore("new")).toBe(0);
    expect(masteryScore("learning")).toBeLessThan(masteryScore("familiar"));
    expect(masteryScore("strong")).toBeLessThan(masteryScore("mastered"));
    expect(masteryScore("mastered")).toBe(100);
  });
});
