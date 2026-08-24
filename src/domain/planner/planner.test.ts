import { describe, expect, it } from "vitest";
import { buildDailyPlan, reviewMinutes, type SkillScore } from "./planner";

const EVEN: SkillScore[] = [
  { key: "vocabulary", score: 50 },
  { key: "listening", score: 50 },
  { key: "grammar", score: 50 },
  { key: "speaking", score: 50 },
];

describe("reviewMinutes (overload protection §64)", () => {
  it("is zero with no reviews", () => {
    expect(reviewMinutes(30, 0)).toBe(0);
  });
  it("never exceeds 40% of the session even with a huge backlog", () => {
    expect(reviewMinutes(30, 1000)).toBeLessThanOrEqual(12);
  });
  it("grows with the backlog", () => {
    expect(reviewMinutes(60, 40)).toBeGreaterThan(reviewMinutes(60, 8));
  });
});

describe("buildDailyPlan", () => {
  it("totals approximately the requested minutes", () => {
    const plan = buildDailyPlan({ minutes: 30, skills: EVEN, reviewsDue: 10, goal: "general" });
    expect(plan.totalMinutes).toBe(30);
  });

  it("omits the review block when nothing is due", () => {
    const plan = buildDailyPlan({ minutes: 30, skills: EVEN, reviewsDue: 0, goal: "general" });
    expect(plan.blocks.find((b) => b.key === "review")).toBeUndefined();
    expect(plan.totalMinutes).toBe(30);
  });

  it("allocates more time to a weaker skill", () => {
    const skills: SkillScore[] = [
      { key: "vocabulary", score: 90 },
      { key: "listening", score: 10 }, // weakest
      { key: "grammar", score: 90 },
      { key: "speaking", score: 90 },
    ];
    const plan = buildDailyPlan({ minutes: 60, skills, reviewsDue: 0, goal: "general" });
    const listening = plan.blocks.find((b) => b.key === "listening")!;
    const vocab = plan.blocks.find((b) => b.key === "vocabulary")!;
    expect(listening.minutes).toBeGreaterThan(vocab.minutes);
    expect(listening.reason).toMatch(/weakest/i);
  });

  it("scales blocks up for a longer session", () => {
    const short = buildDailyPlan({ minutes: 10, skills: EVEN, reviewsDue: 5, goal: "general" });
    const long = buildDailyPlan({ minutes: 90, skills: EVEN, reviewsDue: 5, goal: "general" });
    expect(long.totalMinutes).toBeGreaterThan(short.totalMinutes);
    expect(long.blocks.length).toBeGreaterThanOrEqual(short.blocks.length);
  });

  it("emphasizes conversation/speaking for a trade goal (§55)", () => {
    const general = buildDailyPlan({ minutes: 60, skills: EVEN, reviewsDue: 0, goal: "general" });
    const trade = buildDailyPlan({ minutes: 60, skills: EVEN, reviewsDue: 0, goal: "supplier_trade" });
    const conv = (p: typeof general) => p.blocks.find((b) => b.key === "conversation")?.minutes ?? 0;
    expect(conv(trade)).toBeGreaterThan(conv(general));
  });

  it("keeps a 10-minute session minimal and bounded", () => {
    const plan = buildDailyPlan({ minutes: 10, skills: EVEN, reviewsDue: 20, goal: "general" });
    expect(plan.totalMinutes).toBeLessThanOrEqual(10);
    // No sliver blocks under 3 minutes.
    expect(plan.blocks.every((b) => b.minutes >= 3)).toBe(true);
  });
});
