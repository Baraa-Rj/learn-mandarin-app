import { describe, expect, it } from "vitest";
import {
  isDue,
  newCardState,
  previewIntervals,
  retrievability,
  review,
  State,
} from "./scheduler";

const T0 = new Date("2026-01-01T00:00:00Z");

describe("newCardState", () => {
  it("creates a New card that is due immediately", () => {
    const c = newCardState(T0);
    expect(c.state).toBe(State.New);
    expect(c.reps).toBe(0);
    expect(c.lapses).toBe(0);
    expect(isDue(c, T0)).toBe(true);
  });
});

describe("review scheduling (FSRS)", () => {
  it("schedules a future review after a Good answer", () => {
    const c = newCardState(T0);
    const { next, intervalDays } = review(c, "good", T0);
    expect(next.reps).toBe(1);
    expect(next.due.getTime()).toBeGreaterThan(T0.getTime());
    expect(intervalDays).toBeGreaterThanOrEqual(0);
  });

  it("Easy schedules a longer or equal interval than Good", () => {
    const c = newCardState(T0);
    const good = review(c, "good", T0).intervalDays;
    const easy = review(c, "easy", T0).intervalDays;
    expect(easy).toBeGreaterThanOrEqual(good);
  });

  it("Again schedules the soonest review of all ratings", () => {
    const c = newCardState(T0);
    const intervals = previewIntervals(c, T0);
    expect(intervals.again).toBeLessThanOrEqual(intervals.hard);
    expect(intervals.again).toBeLessThanOrEqual(intervals.good);
    expect(intervals.again).toBeLessThanOrEqual(intervals.easy);
  });

  it("counts a lapse when a matured card is forgotten", () => {
    let c = newCardState(T0);
    // Mature the card with several good reviews across time.
    let now = T0;
    for (let i = 0; i < 4; i++) {
      const r = review(c, "good", now);
      c = r.next;
      now = new Date(c.due.getTime());
    }
    expect(c.state).toBe(State.Review);
    const lapsesBefore = c.lapses;
    const failed = review(c, "again", now).next;
    expect(failed.lapses).toBe(lapsesBefore + 1);
    expect(failed.state).toBe(State.Relearning);
  });

  it("grows stability with successful reviews once in the Review state", () => {
    // Graduate the card into Review first (short-term learning steps can hold
    // stability flat), then assert a Good review extends stability.
    let c = newCardState(T0);
    let now = T0;
    while (c.state !== State.Review) {
      c = review(c, "good", now).next;
      now = new Date(c.due.getTime());
    }
    const before = c.stability;
    c = review(c, "good", now).next;
    expect(c.stability).toBeGreaterThan(before);
  });
});

describe("retrievability", () => {
  it("is high right after a review and decays over time", () => {
    const c = newCardState(T0);
    const reviewed = review(c, "good", T0).next;
    const rNow = retrievability(reviewed, T0);
    const rLater = retrievability(
      reviewed,
      new Date(T0.getTime() + 60 * 86_400_000),
    );
    expect(rNow).toBeGreaterThan(rLater);
    expect(rLater).toBeLessThanOrEqual(1);
    expect(rLater).toBeGreaterThanOrEqual(0);
  });
});
