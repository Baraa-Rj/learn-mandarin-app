import { describe, expect, it } from "vitest";
import { difficultyFor, isDifficulty } from "./difficulty";
import { buildExerciseSet, type VocabForExercise } from "./generate";

const VOCAB: VocabForExercise[] = [
  { id: "1", simplified: "苹果", pinyin: "píngguǒ", definition: "apple" },
  { id: "2", simplified: "水", pinyin: "shuǐ", definition: "water" },
  { id: "3", simplified: "茶", pinyin: "chá", definition: "tea" },
  { id: "4", simplified: "菜", pinyin: "cài", definition: "dish" },
  { id: "5", simplified: "钱", pinyin: "qián", definition: "money" },
  { id: "6", simplified: "书", pinyin: "shū", definition: "book" },
];

const INPUT = {
  vocab: VOCAB,
  sentences: [
    {
      itemId: "s1",
      blankWord: "苹果",
      sentence: {
        id: "s1",
        simplified: "我喜欢吃苹果。",
        pinyin: "Wǒ xǐhuan chī píngguǒ.",
        english: "I like eating apples.",
      },
    },
    {
      itemId: "s2",
      blankWord: "水",
      sentence: {
        id: "s2",
        simplified: "我要喝水。",
        pinyin: "Wǒ yào hē shuǐ.",
        english: "I want to drink water.",
      },
    },
  ],
};

describe("difficultyFor", () => {
  it("defaults new learners to core (not enough data)", () => {
    expect(difficultyFor({ attempts: 0, accuracy: 0 })).toBe("core");
    expect(difficultyFor({ attempts: 3, accuracy: 100 })).toBe("core");
    expect(difficultyFor({ attempts: 3, accuracy: 10 })).toBe("core");
  });

  it("drops to supported when struggling with enough data", () => {
    expect(difficultyFor({ attempts: 20, accuracy: 40 })).toBe("supported");
    expect(difficultyFor({ attempts: 20, accuracy: 54 })).toBe("supported");
  });

  it("rises to stretch when consistently strong", () => {
    expect(difficultyFor({ attempts: 20, accuracy: 82 })).toBe("stretch");
    expect(difficultyFor({ attempts: 50, accuracy: 95 })).toBe("stretch");
  });

  it("stays on core in the wide middle band", () => {
    expect(difficultyFor({ attempts: 20, accuracy: 55 })).toBe("core");
    expect(difficultyFor({ attempts: 20, accuracy: 70 })).toBe("core");
    expect(difficultyFor({ attempts: 20, accuracy: 81 })).toBe("core");
  });

  it("isDifficulty guards unknown input", () => {
    expect(isDifficulty("core")).toBe(true);
    expect(isDifficulty("hard")).toBe(false);
    expect(isDifficulty(undefined)).toBe(false);
  });
});

describe("buildExerciseSet difficulty shaping", () => {
  const kinds = (d: "supported" | "core" | "stretch") =>
    buildExerciseSet(INPUT, 5, d).map((e) => e.kind);

  it("supported has no open translation and is recognition-first", () => {
    const k = kinds("supported");
    expect(k).not.toContain("translate");
    expect(k.filter((x) => x === "mcq").length).toBe(VOCAB.length);
  });

  it("stretch emphasizes production (translate per sentence, few MCQs)", () => {
    const k = kinds("stretch");
    expect(k.filter((x) => x === "translate").length).toBe(INPUT.sentences.length);
    expect(k.filter((x) => x === "mcq").length).toBeLessThan(VOCAB.length);
  });

  it("core is unchanged and deterministic", () => {
    const a = buildExerciseSet(INPUT, 5).map((e) => e.id);
    const b = buildExerciseSet(INPUT, 5, "core").map((e) => e.id);
    expect(a).toEqual(b);
  });

  it("every set has unique exercise ids (safe for grade lookup)", () => {
    for (const d of ["supported", "core", "stretch"] as const) {
      const ids = buildExerciseSet(INPUT, 5, d).map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
