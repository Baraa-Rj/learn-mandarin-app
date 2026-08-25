import { describe, expect, it } from "vitest";
import { toneOfSyllable, stripToneMarks, tonesOf } from "./tone";

describe("toneOfSyllable", () => {
  it("reads the ma minimal set", () => {
    expect(toneOfSyllable("mā")).toBe(1);
    expect(toneOfSyllable("má")).toBe(2);
    expect(toneOfSyllable("mǎ")).toBe(3);
    expect(toneOfSyllable("mà")).toBe(4);
    expect(toneOfSyllable("ma")).toBe(0);
  });

  it("finds the mark wherever it sits in the final", () => {
    expect(toneOfSyllable("hǎo")).toBe(3);
    expect(toneOfSyllable("shuǐ")).toBe(3);
    expect(toneOfSyllable("xué")).toBe(2);
    expect(toneOfSyllable("cài")).toBe(4);
  });

  it("handles ü tones", () => {
    expect(toneOfSyllable("nǚ")).toBe(3);
    expect(toneOfSyllable("lǜ")).toBe(4);
  });
});

describe("stripToneMarks", () => {
  it("removes marks and restores base vowels", () => {
    expect(stripToneMarks("mǎ")).toBe("ma");
    expect(stripToneMarks("hǎo")).toBe("hao");
    expect(stripToneMarks("píngguǒ")).toBe("pingguo");
    expect(stripToneMarks("nǚ")).toBe("nü");
  });

  it("preserves casing and unmarked text", () => {
    expect(stripToneMarks("Wǒ")).toBe("Wo");
    expect(stripToneMarks("Zhōngwén")).toBe("Zhongwen");
  });
});

describe("tonesOf", () => {
  it("reads a single syllable", () => {
    expect(tonesOf("mǎ")).toEqual([3]);
    expect(tonesOf("ma")).toEqual([0]);
  });

  it("reads run-together multi-syllable words", () => {
    expect(tonesOf("xuéxí")).toEqual([2, 2]);
    expect(tonesOf("píngguǒ")).toEqual([2, 3]);
  });

  it("treats an unmarked space-separated syllable as neutral", () => {
    expect(tonesOf("nǐ hǎo")).toEqual([3, 3]);
    expect(tonesOf("xiè xie")).toEqual([4, 0]);
  });
});
