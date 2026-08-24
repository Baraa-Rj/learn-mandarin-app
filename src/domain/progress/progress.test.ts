import { describe, expect, it } from "vitest";
import { fluencyStage, overallLevel } from "./fluency";
import { nextStreak } from "./streak";

describe("fluencyStage", () => {
  it("maps scores to capability stages, not a bare number (§53)", () => {
    expect(fluencyStage(0).stage).toBe("Absolute Beginner");
    expect(fluencyStage(15).stage).toBe("Beginner");
    expect(fluencyStage(55).stage).toBe("Intermediate");
    expect(fluencyStage(95).stage).toBe("Advanced");
    expect(fluencyStage(55).ability).toMatch(/conversation/i);
  });
});

describe("overallLevel", () => {
  it("averages skill scores", () => {
    expect(overallLevel([0, 100])).toBe(50);
    expect(overallLevel([])).toBe(0);
  });
});

describe("nextStreak", () => {
  const today = new Date("2026-08-24T12:00:00Z");
  it("starts at 1 with no history", () => {
    expect(nextStreak(0, null, today)).toEqual({ streak: 1, updated: true });
  });
  it("does not change on the same day", () => {
    const r = nextStreak(5, new Date("2026-08-24T01:00:00Z"), today);
    expect(r).toEqual({ streak: 5, updated: false });
  });
  it("increments on a consecutive day", () => {
    const r = nextStreak(5, new Date("2026-08-23T20:00:00Z"), today);
    expect(r).toEqual({ streak: 6, updated: true });
  });
  it("resets after a gap", () => {
    const r = nextStreak(5, new Date("2026-08-20T20:00:00Z"), today);
    expect(r).toEqual({ streak: 1, updated: true });
  });
});
