import { describe, expect, it } from "vitest";
import { gradeExercise, normalize } from "./grade";
import {
  buildExerciseSet,
  genMcqMeaning,
  genMcqPinyinToChar,
  genMcqCharToPinyin,
  genMcqSoundToChar,
  genRecognitionMcq,
  genToneId,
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

describe("recognition MCQ variants", () => {
  it("pinyin→char: prompt is pinyin, choices are characters, answer is the hanzi", () => {
    const ex = genMcqPinyinToChar(VOCAB[1], VOCAB, 3); // 水 shuǐ
    expect(ex.variant).toBe("pinyin_to_char");
    expect(ex.prompt).toBe("shuǐ");
    expect(ex.choices).toContain("水");
    expect(ex.choices[ex.answerIndex]).toBe("水");
    expect(gradeExercise(ex, String(ex.answerIndex)).correct).toBe(true);
  });

  it("char→pinyin: prompt is hanzi, choices are pinyin", () => {
    const ex = genMcqCharToPinyin(VOCAB[2], VOCAB, 3); // 茶 chá
    expect(ex.variant).toBe("char_to_pinyin");
    expect(ex.prompt).toBe("茶");
    expect(ex.choices[ex.answerIndex]).toBe("chá");
    expect(ex.promptPinyin).toBeUndefined(); // must not leak the answer
  });

  it("sound→char: carries audioText and hanzi choices; prompt equals the answer", () => {
    const ex = genMcqSoundToChar(VOCAB[3], VOCAB, 3); // 菜 cài
    expect(ex.variant).toBe("sound_to_char");
    expect(ex.audioText).toBe("菜");
    expect(ex.choices[ex.answerIndex]).toBe("菜");
    // prompt equals the answer on the server side (stripped for the client).
    expect(ex.prompt).toBe("菜");
  });

  it("has no duplicate choices", () => {
    const dup: VocabForExercise[] = [
      { id: "a", simplified: "在", pinyin: "zài", definition: "at" },
      { id: "b", simplified: "再", pinyin: "zài", definition: "again" },
      { id: "c", simplified: "菜", pinyin: "cài", definition: "dish" },
      { id: "d", simplified: "才", pinyin: "cái", definition: "only then" },
    ];
    const ex = genMcqCharToPinyin(dup[0], dup, 1); // answer zài; b also zài
    const unique = new Set(ex.choices);
    expect(unique.size).toBe(ex.choices.length);
  });

  it("rotation interleaves directions and falls back to meaning for a lone word", () => {
    const variants = VOCAB.map((v, i) => genRecognitionMcq(v, VOCAB, i, i).variant);
    expect(new Set(variants).size).toBeGreaterThan(1);
    const lone = genRecognitionMcq(VOCAB[0], [VOCAB[0]], 1, 1);
    expect(lone.variant).toBe("meaning");
  });
});

describe("tone id generation + grading", () => {
  it("derives the tone and withholds the toned pinyin", () => {
    const ex = genToneId(VOCAB[1]); // 水 shuǐ → 3rd
    expect(ex).not.toBeNull();
    if (!ex) return;
    expect(ex.kind).toBe("tone_id");
    expect(ex.answer).toBe("3");
    expect(ex.skill).toBe("tones");
    expect(ex.pinyinPlain).toBe("shui"); // no tone mark leaked
    expect(ex.audioText).toBe("水");
    expect(ex.choices).toContain("3");
  });

  it("grades the right tone correct and a wrong tone as a tones mistake", () => {
    const ex = genToneId(VOCAB[2]); // 茶 chá → 2nd
    if (!ex) return;
    expect(gradeExercise(ex, "2").correct).toBe(true);
    const wrong = gradeExercise(ex, "4");
    expect(wrong.correct).toBe(false);
    expect(wrong.mistake?.type).toBe("tones");
  });

  it("returns null for multi-character words (no single tone to identify)", () => {
    expect(genToneId(VOCAB[0])).toBeNull(); // 苹果 píngguǒ
    // Regression: 谢谢's pinyin "xièxie" carries one tone mark but is two
    // syllables — it must not be treated as single-syllable.
    expect(
      genToneId({ id: "x", simplified: "谢谢", pinyin: "xièxie", definition: "thanks" }),
    ).toBeNull();
  });

  it("offers a neutral choice only when the answer is neutral", () => {
    const neutral = genToneId({
      id: "n",
      simplified: "吗",
      pinyin: "ma",
      definition: "(question particle)",
    });
    expect(neutral?.answer).toBe("0");
    expect(neutral?.choices).toContain("0");
  });

  it("is included as a warm-up in a built set with single-syllable vocab", () => {
    const set = buildExerciseSet({ vocab: VOCAB, sentences: [] }, 5);
    const tone = set.filter((e) => e.kind === "tone_id");
    expect(tone.length).toBeGreaterThan(0);
    // Warm-up leads the set.
    expect(set[0].kind).toBe("tone_id");
  });
});

describe("seededShuffle", () => {
  it("is a permutation (same multiset)", () => {
    const rng = mulberry32(9);
    const out = seededShuffle([1, 2, 3, 4, 5], rng);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
