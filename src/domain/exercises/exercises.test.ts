import { describe, expect, it } from "vitest";
import { gradeExercise, normalize } from "./grade";
import {
  buildExerciseSet,
  genMcqMeaning,
  genWordOrder,
  seededShuffle,
  mulberry32,
  type VocabForExercise,
  type SentenceForExercise,
} from "./generate";

const VOCAB: VocabForExercise[] = [
  { id: "1", simplified: "苹果", pinyin: "píngguǒ", definition: "apple" },
  { id: "2", simplified: "水", pinyin: "shuǐ", definition: "water" },
  { id: "3", simplified: "茶", pinyin: "chá", definition: "tea" },
  { id: "4", simplified: "菜", pinyin: "cài", definition: "dish" },
  { id: "5", simplified: "钱", pinyin: "qián", definition: "money" },
];

describe("normalize", () => {
  it("ignores spaces and punctuation but keeps characters", () => {
    expect(normalize("我 今天， 很忙。")).toBe("我今天很忙");
    expect(normalize("Ni Hao!")).toBe("nihao");
  });
});

describe("mcq generation + grading", () => {
  it("puts the correct definition among the choices and indexes it correctly", () => {
    const ex = genMcqMeaning(VOCAB[0], VOCAB, 42);
    expect(ex.choices).toContain("apple");
    expect(ex.choices[ex.answerIndex]).toBe("apple");
    expect(ex.choices.length).toBe(4);
  });

  it("grades the right choice as correct and a wrong one as a mistake", () => {
    const ex = genMcqMeaning(VOCAB[0], VOCAB, 42);
    expect(gradeExercise(ex, String(ex.answerIndex)).correct).toBe(true);
    const wrongIndex = (ex.answerIndex + 1) % ex.choices.length;
    const res = gradeExercise(ex, String(wrongIndex));
    expect(res.correct).toBe(false);
    expect(res.mistake).toBeDefined();
  });

  it("is deterministic for a given seed", () => {
    const a = genMcqMeaning(VOCAB[0], VOCAB, 7);
    const b = genMcqMeaning(VOCAB[0], VOCAB, 7);
    expect(a.choices).toEqual(b.choices);
  });
});

describe("word order", () => {
  const sentence: SentenceForExercise = {
    id: "s1",
    simplified: "我今天很忙。",
    pinyin: "Wǒ jīntiān hěn máng.",
    english: "I'm very busy today.",
  };

  it("shuffles tokens but grades the correct order", () => {
    const ex = genWordOrder(sentence, "s1", 3);
    expect(ex.tokens.length).toBe(5); // punctuation stripped
    expect(ex.answer).toBe("我今天很忙");
    expect(gradeExercise(ex, "我今天很忙").correct).toBe(true);
    expect(gradeExercise(ex, "今天我很忙").correct).toBe(false);
  });
});

describe("fill blank + translate via buildExerciseSet", () => {
  it("builds a mixed set and grades fill-in and translation", () => {
    const set = buildExerciseSet(
      {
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
        ],
      },
      5,
    );
    const fill = set.find((e) => e.kind === "fill_blank");
    expect(fill).toBeDefined();
    if (fill && fill.kind === "fill_blank") {
      expect(fill.sentence).toContain("___");
      expect(gradeExercise(fill, "苹果").correct).toBe(true);
      expect(gradeExercise(fill, "水").correct).toBe(false);
    }
  });
});

describe("seededShuffle", () => {
  it("is a permutation (same multiset)", () => {
    const rng = mulberry32(9);
    const out = seededShuffle([1, 2, 3, 4, 5], rng);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
