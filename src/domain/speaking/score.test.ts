import { describe, expect, it } from "vitest";
import { compareTranscript, levenshtein } from "./score";

describe("levenshtein", () => {
  it("computes edit distance", () => {
    expect(levenshtein("我很忙", "我很忙")).toBe(0);
    expect(levenshtein("我很忙", "我不忙")).toBe(1);
    expect(levenshtein("", "abc")).toBe(3);
  });
});

describe("compareTranscript", () => {
  it("marks an exact match as great", () => {
    const r = compareTranscript("我今天很忙", "我今天很忙。");
    expect(r.exact).toBe(true);
    expect(r.similarity).toBe(1);
    expect(r.rating).toBe("great");
    expect(r.missing).toEqual([]);
  });

  it("is close for a one-character slip", () => {
    const r = compareTranscript("我今天很忙", "我今天很茫");
    expect(r.exact).toBe(false);
    expect(r.similarity).toBeGreaterThan(0.6);
    expect(r.rating).toBe("close");
  });

  it("reports missing characters and low rating for a poor attempt", () => {
    const r = compareTranscript("我想喝水", "你好");
    expect(r.rating).toBe("keep_practicing");
    expect(r.missing.length).toBeGreaterThan(0);
  });

  it("handles an empty transcript honestly", () => {
    const r = compareTranscript("你好", "");
    expect(r.rating).toBe("none");
    expect(r.similarity).toBe(0);
  });
});
