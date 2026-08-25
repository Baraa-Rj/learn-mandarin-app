import { describe, expect, it } from "vitest";
import { exerciseAudio } from "./audio";
import {
  genMcqMeaning,
  genMcqCharToPinyin,
  genMcqSoundToChar,
  genToneId,
  type VocabForExercise,
} from "./generate";
import type { FillBlankExercise, TranslateExercise } from "./types";

const POOL: VocabForExercise[] = [
  { id: "1", simplified: "水", pinyin: "shuǐ", definition: "water" },
  { id: "2", simplified: "茶", pinyin: "chá", definition: "tea" },
  { id: "3", simplified: "菜", pinyin: "cài", definition: "dish" },
];

describe("exerciseAudio — engine decides scaffold vs target (§16)", () => {
  it("sound→char audio is the target (must be heard)", () => {
    const ex = genMcqSoundToChar(POOL[0], POOL, 1);
    expect(exerciseAudio(ex)).toEqual({ text: "水", when: "target" });
  });

  it("tone id audio is the target", () => {
    const ex = genToneId(POOL[0])!;
    expect(exerciseAudio(ex).when).toBe("target");
  });

  it("meaning MCQ audio is harmless reinforcement (any time)", () => {
    const ex = genMcqMeaning(POOL[0], POOL, 1);
    expect(exerciseAudio(ex)).toEqual({ text: "水", when: "always" });
  });

  it("char→pinyin audio would reveal the answer — only after answering", () => {
    const ex = genMcqCharToPinyin(POOL[0], POOL, 1);
    expect(exerciseAudio(ex).when).toBe("after");
  });

  it("fill-blank/translate audio is the answer — only after answering", () => {
    const fill: FillBlankExercise = {
      id: "f",
      kind: "fill_blank",
      skill: "vocabulary",
      itemRef: { itemType: "sentence", itemId: "s" },
      instruction: "",
      sentence: "我喝___",
      english: "I drink tea",
      answer: "茶",
    };
    expect(exerciseAudio(fill)).toEqual({ text: "茶", when: "after" });

    const tr: TranslateExercise = {
      id: "t",
      kind: "translate",
      skill: "production",
      itemRef: { itemType: "sentence", itemId: "s" },
      instruction: "",
      source: "I drink tea",
      direction: "en2zh",
      answer: "我喝茶",
    };
    expect(exerciseAudio(tr).when).toBe("after");
  });
});
