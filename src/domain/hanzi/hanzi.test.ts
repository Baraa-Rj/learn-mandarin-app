import { describe, expect, it } from "vitest";
import {
  buildTokens,
  gradeHanzi,
  hanziChoices,
  meaningChoices,
  type HanziLite,
} from "./drills";
import { radicalGloss } from "./radicals";

const POOL: HanziLite[] = [
  { hanzi: "好", pinyin: "hǎo", meaning: "good; well", components: ["女", "子"] },
  { hanzi: "妈", pinyin: "mā", meaning: "mother", components: ["女", "马"] },
  { hanzi: "你", pinyin: "nǐ", meaning: "you", components: ["亻", "尔"] },
  { hanzi: "他", pinyin: "tā", meaning: "he; him", components: ["亻", "也"] },
  { hanzi: "水", pinyin: "shuǐ", meaning: "water", components: ["水"] },
  { hanzi: "国", pinyin: "guó", meaning: "country", components: ["囗", "玉"] },
];
const HAO = POOL[0];

describe("meaningChoices", () => {
  it("includes the correct meaning and is deterministic for a seed", () => {
    const a = meaningChoices(HAO, POOL, 7);
    const b = meaningChoices(HAO, POOL, 7);
    expect(a).toEqual(b);
    expect(a).toContain("good; well");
    expect(a.length).toBe(4);
    expect(new Set(a).size).toBe(a.length); // no duplicates
  });
});

describe("hanziChoices", () => {
  it("includes the target and prefers look-alikes sharing a component", () => {
    const choices = hanziChoices(HAO, POOL, 3);
    expect(choices).toContain("好");
    // 妈 shares 女 with 好 → should be favoured as a distractor.
    expect(choices).toContain("妈");
    expect(new Set(choices).size).toBe(choices.length);
  });
});

describe("buildTokens", () => {
  it("contains all real components plus distractors, unique", () => {
    const tokens = buildTokens(HAO, POOL, 5, 2);
    expect(tokens).toEqual(expect.arrayContaining(["女", "子"]));
    expect(tokens.length).toBeGreaterThan(HAO.components.length);
    expect(new Set(tokens).size).toBe(tokens.length);
  });
});

describe("gradeHanzi", () => {
  it("grades recognize against the meaning", () => {
    expect(gradeHanzi("recognize", HAO, "good; well").correct).toBe(true);
    expect(gradeHanzi("recognize", HAO, "mother").correct).toBe(false);
  });
  it("grades produce against the character", () => {
    expect(gradeHanzi("produce", HAO, "好").correct).toBe(true);
    expect(gradeHanzi("produce", HAO, "妈").correct).toBe(false);
  });
  it("grades build as a component set, order-insensitive", () => {
    expect(gradeHanzi("build", HAO, "子,女").correct).toBe(true);
    expect(gradeHanzi("build", HAO, "女,子").correct).toBe(true);
    expect(gradeHanzi("build", HAO, "女").correct).toBe(false);
    expect(gradeHanzi("build", HAO, "女,子,马").correct).toBe(false);
    expect(gradeHanzi("build", HAO, "女,马").correct).toBe(false);
  });
});

describe("radicalGloss", () => {
  it("glosses known radicals and returns empty for unknown", () => {
    expect(radicalGloss("亻")).toMatch(/person/);
    expect(radicalGloss("讠")).toMatch(/speech/);
    expect(radicalGloss("好")).toBe("");
  });
});
