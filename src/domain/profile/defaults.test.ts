import { describe, expect, it } from "vitest";
import { defaultSkills, skillScore } from "./defaults";
import { MACRO_SKILLS } from "./types";

describe("defaultSkills", () => {
  it("creates one macro skill per named area, all starting at 0", () => {
    const skills = defaultSkills();
    expect(skills).toHaveLength(MACRO_SKILLS.length);
    expect(skills.every((s) => s.category === "macro")).toBe(true);
    expect(skills.every((s) => s.score === 0)).toBe(true);
    expect(skills.map((s) => s.key)).toContain("pronunciation");
  });
});

describe("skillScore", () => {
  it("is 0 with no attempts", () => {
    expect(skillScore(0, 0)).toBe(0);
  });

  it("does not treat a single correct answer as mastery", () => {
    // 1/1 correct but low confidence → well below 100 (§35).
    expect(skillScore(1, 1)).toBeLessThan(20);
  });

  it("rewards sustained accuracy over volume", () => {
    expect(skillScore(20, 20)).toBe(100);
    expect(skillScore(10, 20)).toBe(50);
  });
});
