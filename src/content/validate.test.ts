import { describe, expect, it } from "vitest";
import {
  checkVocabulary,
  checkCharacters,
  checkCharacterCoverage,
  checkContent,
} from "./validate";
import type { SeedVocabulary, SeedCharacter } from "./types";

// These prove the validators actually CATCH authoring errors — the whole point
// of turning content mistakes into failing checks before the curriculum scales.

function vocab(p: Partial<SeedVocabulary>): SeedVocabulary {
  return {
    simplified: "好",
    pinyin: "hǎo",
    tonePattern: "3",
    definition: "good",
    partOfSpeech: "adj",
    frequencyRank: 1,
    hskLevel: 1,
    characterList: ["好"],
    examples: [{ simplified: "很好", pinyin: "hěn hǎo", english: "very good" }],
    ...p,
  };
}

function char(p: Partial<SeedCharacter>): SeedCharacter {
  return {
    hanzi: "好",
    pinyin: "hǎo",
    tone: 3,
    meaning: "good",
    radical: "女",
    components: [],
    strokeCount: 6,
    hskLevel: 1,
    frequencyRank: 1,
    commonWords: [],
    ...p,
  };
}

describe("checkVocabulary catches authoring errors", () => {
  it("passes a well-formed word", () => {
    expect(checkVocabulary([vocab({})])).toEqual([]);
  });

  it("flags a tonePattern whose token count != character count", () => {
    const errs = checkVocabulary([
      vocab({ simplified: "你好", pinyin: "nǐ hǎo", tonePattern: "3" }),
    ]);
    expect(errs.some((e) => e.includes("tonePattern"))).toBe(true);
  });

  it("flags pinyin tone marks that disagree with the pattern", () => {
    // Pattern says 2,2 but pinyin marks are 3,3.
    const errs = checkVocabulary([
      vocab({ simplified: "你好", pinyin: "nǐ hǎo", tonePattern: "2,2" }),
    ]);
    expect(errs.some((e) => e.includes("disagree"))).toBe(true);
  });

  it("accepts a neutral-tone syllable (marks agree with non-neutral tones)", () => {
    expect(
      checkVocabulary([
        vocab({
          simplified: "谢谢",
          pinyin: "xièxie",
          tonePattern: "4,0",
          characterList: ["谢", "谢"],
          examples: [{ simplified: "谢谢你", pinyin: "xièxie nǐ", english: "thanks" }],
        }),
      ]),
    ).toEqual([]);
  });

  it("flags a word whose examples never contain it", () => {
    const errs = checkVocabulary([
      vocab({
        simplified: "苹果",
        pinyin: "píngguǒ",
        tonePattern: "2,3",
        characterList: ["苹", "果"],
        examples: [{ simplified: "我很好", pinyin: "wǒ hěn hǎo", english: "I'm fine" }],
      }),
    ]);
    expect(errs.some((e) => e.includes("no example"))).toBe(true);
  });
});

describe("checkCharacters catches malformed rows", () => {
  it("flags a multi-character hanzi and a zero stroke count", () => {
    const errs = checkCharacters([char({ hanzi: "你好" }), char({ strokeCount: 0 })]);
    expect(errs.some((e) => e.includes("exactly one"))).toBe(true);
    expect(errs.some((e) => e.includes("strokeCount"))).toBe(true);
  });
});

describe("checkCharacterCoverage ratchets on undefined component chars", () => {
  it("passes when the component character is defined", () => {
    const res = checkCharacterCoverage([vocab({})], [char({ hanzi: "好" })], new Set());
    expect(res.errors).toEqual([]);
  });

  it("fails a new word that pulls in an undefined, non-allowlisted character", () => {
    const res = checkCharacterCoverage(
      [vocab({ simplified: "他", pinyin: "tā", tonePattern: "1", characterList: ["他"] })],
      [char({ hanzi: "好" })],
      new Set(), // empty allowlist
    );
    expect(res.errors.some((e) => e.includes("他"))).toBe(true);
  });

  it("allows an undefined character while it is on the allowlist", () => {
    const res = checkCharacterCoverage(
      [vocab({ simplified: "他", pinyin: "tā", tonePattern: "1", characterList: ["他"] })],
      [char({ hanzi: "好" })],
      new Set(["他"]),
    );
    expect(res.errors).toEqual([]);
  });
});

describe("checkContent on the real seed", () => {
  it("has no errors (the shipped curriculum is well-formed)", () => {
    expect(checkContent().errors).toEqual([]);
  });
});
