import type {
  Exercise,
  FillBlankExercise,
  McqExercise,
  McqVariant,
  ToneIdExercise,
  TranslateExercise,
  WordOrderExercise,
} from "./types";
import type { Difficulty } from "./difficulty";
import { stripToneMarks, toneOfSyllable } from "../pinyin/tone";

// Deterministic PRNG (mulberry32) so generated exercises are reproducible and
// testable — same seed, same exercise.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface VocabForExercise {
  id: string;
  simplified: string;
  pinyin: string;
  definition: string;
}

export interface SentenceForExercise {
  id: string;
  simplified: string;
  pinyin: string;
  english: string;
  /** A word appearing in the sentence that can be blanked. */
  blankWord?: string;
}

/** Pick up to 3 distinct distractors from the pool, mapped to a field. */
function pickDistractors(
  target: VocabForExercise,
  pool: VocabForExercise[],
  field: (v: VocabForExercise) => string,
  rng: () => number,
): string[] {
  const answer = field(target);
  const seen = new Set<string>([answer]);
  const out: string[] = [];
  for (const v of seededShuffle(pool.filter((p) => p.id !== target.id), rng)) {
    const val = field(v);
    if (seen.has(val)) continue; // avoid duplicate choices (e.g. same meaning)
    seen.add(val);
    out.push(val);
    if (out.length === 3) break;
  }
  return out;
}

/**
 * Multiple-choice: show the word, pick the meaning. Distractors are other
 * definitions from the pool. Deterministic given the seed.
 */
export function genMcqMeaning(
  target: VocabForExercise,
  pool: VocabForExercise[],
  seed: number,
): McqExercise {
  const rng = mulberry32(seed);
  const distractors = pickDistractors(target, pool, (v) => v.definition, rng);
  const choices = seededShuffle([target.definition, ...distractors], rng);
  return {
    id: `mcq-${target.id}`,
    kind: "mcq",
    variant: "meaning",
    skill: "vocabulary",
    itemRef: { itemType: "vocabulary", itemId: target.id },
    instruction: "What does this word mean?",
    prompt: target.simplified,
    promptPinyin: target.pinyin,
    choices,
    answerIndex: choices.indexOf(target.definition),
  };
}

/** Pinyin → character: read the pinyin, pick the hanzi (§5). */
export function genMcqPinyinToChar(
  target: VocabForExercise,
  pool: VocabForExercise[],
  seed: number,
): McqExercise {
  const rng = mulberry32(seed);
  const distractors = pickDistractors(target, pool, (v) => v.simplified, rng);
  const choices = seededShuffle([target.simplified, ...distractors], rng);
  return {
    id: `mcq-p2c-${target.id}`,
    kind: "mcq",
    variant: "pinyin_to_char",
    skill: "reading",
    itemRef: { itemType: "vocabulary", itemId: target.id },
    instruction: "Which character matches this pinyin?",
    prompt: target.pinyin,
    choices,
    answerIndex: choices.indexOf(target.simplified),
  };
}

/** Character → pinyin: read the hanzi, pick the pinyin (§5). */
export function genMcqCharToPinyin(
  target: VocabForExercise,
  pool: VocabForExercise[],
  seed: number,
): McqExercise {
  const rng = mulberry32(seed);
  const distractors = pickDistractors(target, pool, (v) => v.pinyin, rng);
  const choices = seededShuffle([target.pinyin, ...distractors], rng);
  return {
    id: `mcq-c2p-${target.id}`,
    kind: "mcq",
    variant: "char_to_pinyin",
    skill: "pronunciation",
    itemRef: { itemType: "vocabulary", itemId: target.id },
    instruction: "What is the pinyin for this word?",
    prompt: target.simplified,
    choices,
    answerIndex: choices.indexOf(target.pinyin),
  };
}

/** Sound → character: hear it, pick the hanzi (§5,§8). */
export function genMcqSoundToChar(
  target: VocabForExercise,
  pool: VocabForExercise[],
  seed: number,
): McqExercise {
  const rng = mulberry32(seed);
  const distractors = pickDistractors(target, pool, (v) => v.simplified, rng);
  const choices = seededShuffle([target.simplified, ...distractors], rng);
  return {
    id: `mcq-s2c-${target.id}`,
    kind: "mcq",
    variant: "sound_to_char",
    skill: "listening",
    itemRef: { itemType: "vocabulary", itemId: target.id },
    instruction: "Listen and choose the character you hear.",
    // prompt equals the answer, so it MUST be stripped for the client (see
    // toClientExercise). The learner only hears audioText and picks from choices.
    prompt: target.simplified,
    audioText: target.simplified,
    choices,
    answerIndex: choices.indexOf(target.simplified),
  };
}

/**
 * Rotate through recognition directions so a lesson interleaves modes (§8)
 * instead of asking word→meaning every time. A pool of one word can only be
 * meaning (no distractors of the other kinds make sense), so we fall back.
 */
const MCQ_ROTATION: McqVariant[] = [
  "meaning",
  "pinyin_to_char",
  "sound_to_char",
  "char_to_pinyin",
];

export function genRecognitionMcq(
  target: VocabForExercise,
  pool: VocabForExercise[],
  seed: number,
  variantIndex: number,
): McqExercise {
  const variant =
    pool.length < 2 ? "meaning" : MCQ_ROTATION[variantIndex % MCQ_ROTATION.length];
  switch (variant) {
    case "pinyin_to_char":
      return genMcqPinyinToChar(target, pool, seed);
    case "char_to_pinyin":
      return genMcqCharToPinyin(target, pool, seed);
    case "sound_to_char":
      return genMcqSoundToChar(target, pool, seed);
    case "meaning":
      return genMcqMeaning(target, pool, seed);
  }
}

/** Fill in the blanked word within an example sentence. */
export function genFillBlank(
  sentence: SentenceForExercise,
  word: string,
  itemId: string,
): FillBlankExercise {
  const blanked = sentence.simplified.replace(word, "___");
  return {
    id: `fill-${itemId}`,
    kind: "fill_blank",
    skill: "vocabulary",
    itemRef: { itemType: "sentence", itemId },
    instruction: "Fill in the missing word.",
    sentence: blanked,
    pinyin: sentence.pinyin,
    english: sentence.english,
    answer: word,
  };
}

/** Arrange shuffled characters/words into the correct sentence. */
export function genWordOrder(
  sentence: SentenceForExercise,
  itemId: string,
  seed: number,
): WordOrderExercise {
  const rng = mulberry32(seed);
  // Tokenize by character for short sentences (no reliable word segmentation).
  const tokens = [...sentence.simplified].filter(
    (t) => !/[，。！？、,.!?]/.test(t),
  );
  let shuffled = seededShuffle(tokens, rng);
  // Ensure the shuffle isn't accidentally already correct.
  if (shuffled.join("") === tokens.join("") && tokens.length > 1) {
    shuffled = [...tokens].reverse();
  }
  return {
    id: `order-${itemId}`,
    kind: "word_order",
    skill: "grammar",
    itemRef: { itemType: "sentence", itemId },
    instruction: "Arrange into a correct sentence.",
    tokens: shuffled,
    answer: tokens.join(""),
    english: sentence.english,
  };
}

/** English → Chinese production. */
export function genTranslateEn2Zh(
  sentence: SentenceForExercise,
  itemId: string,
): TranslateExercise {
  const answer = sentence.simplified.replace(/[，。！？、]/g, "");
  return {
    id: `tr-${itemId}`,
    kind: "translate",
    skill: "production",
    itemRef: { itemType: "sentence", itemId },
    instruction: "Translate into Chinese.",
    source: sentence.english,
    direction: "en2zh",
    answer,
    acceptable: [sentence.simplified],
  };
}

/**
 * Tone identification (§6). Only valid for a single-*character* item — one hanzi
 * is exactly one syllable in Mandarin, so the tone is unambiguous. Multi-character
 * words (even ones whose pinyin carries a single tone mark, like 谢谢 xièxie) are
 * skipped: asking "which tone?" only makes sense for a single syllable. Choices
 * always offer the four contour tones, plus neutral when the answer is neutral,
 * so the learner meets 1/2/3/4 consistently (§6).
 */
export function genToneId(
  target: VocabForExercise,
): ToneIdExercise | null {
  if ([...target.simplified].length !== 1) return null;
  const tone = toneOfSyllable(target.pinyin);
  const choices = tone === 0 ? ["1", "2", "3", "4", "0"] : ["1", "2", "3", "4"];
  return {
    id: `tone-${target.id}`,
    kind: "tone_id",
    skill: "tones",
    itemRef: { itemType: "vocabulary", itemId: target.id },
    instruction: "Listen and choose the tone.",
    hanzi: target.simplified,
    pinyinPlain: stripToneMarks(target.pinyin),
    audioText: target.simplified,
    choices,
    answer: String(tone),
  };
}

export interface LessonExerciseInput {
  vocab: VocabForExercise[];
  sentences: { itemId: string; sentence: SentenceForExercise; blankWord: string }[];
}

/**
 * Build a mixed exercise set for a lesson, progressing controlled → productive
 * (§14). Deterministic given (input, seed, difficulty) so it can be rebuilt for
 * authoritative grading. Difficulty (§20) reshapes the recognition↔production
 * balance:
 *  - supported: recognition-first — MCQ for every word, then guided fill-blank +
 *    word-order per sentence (no open translation yet).
 *  - core: the balanced default (unchanged).
 *  - stretch: production-first — MCQ only for a few words, then fill-blank +
 *    word-order + open translation per sentence.
 */
/**
 * Tone warm-up: an ear-training tone-ID for each single-syllable word (§6),
 * capped so a lesson doesn't become all tone drills. Recurs in every lesson that
 * has single-syllable vocab, keeping tones a continuous thread — not a one-off.
 */
function toneWarmup(vocab: VocabForExercise[], cap: number): Exercise[] {
  const out: Exercise[] = [];
  for (const v of vocab) {
    if (out.length >= cap) break;
    const ex = genToneId(v);
    if (ex) out.push(ex);
  }
  return out;
}

export function buildExerciseSet(
  input: LessonExerciseInput,
  seed = 1,
  difficulty: Difficulty = "core",
): Exercise[] {
  const exercises: Exercise[] = [];

  // Supported learners get more ear-training up front; stronger learners fewer.
  const toneCap = difficulty === "supported" ? 5 : difficulty === "stretch" ? 2 : 3;
  exercises.push(...toneWarmup(input.vocab, toneCap));

  if (difficulty === "supported") {
    // Gentler recognition: alternate meaning ↔ pinyin→character only (no
    // audio-only or pinyin-recall directions yet for a struggling learner).
    input.vocab.forEach((v, i) => {
      exercises.push(
        i % 2 === 0
          ? genMcqMeaning(v, input.vocab, seed + i)
          : genMcqPinyinToChar(v, input.vocab, seed + i),
      );
    });
    input.sentences.forEach((s, i) => {
      exercises.push(genFillBlank(s.sentence, s.blankWord, s.itemId));
      exercises.push(genWordOrder(s.sentence, s.itemId, seed + 100 + i));
    });
    return exercises;
  }

  if (difficulty === "stretch") {
    // Recognition is easy for a strong learner — only a few MCQs to warm up, but
    // interleave the harder directions (sound/pinyin recall) via the rotation.
    const mcqCount = Math.max(1, Math.ceil(input.vocab.length / 3));
    input.vocab.forEach((v, i) => {
      if (i < mcqCount)
        exercises.push(genRecognitionMcq(v, input.vocab, seed + i, i + 2));
    });
    input.sentences.forEach((s, i) => {
      exercises.push(genFillBlank(s.sentence, s.blankWord, s.itemId));
      exercises.push(genWordOrder(s.sentence, s.itemId, seed + 100 + i));
      exercises.push(genTranslateEn2Zh(s.sentence, s.itemId));
    });
    return exercises;
  }

  // core (default) — balanced mix, interleaving recognition directions (§8).
  input.vocab.forEach((v, i) => {
    exercises.push(genRecognitionMcq(v, input.vocab, seed + i, i));
  });
  input.sentences.forEach((s, i) => {
    exercises.push(genFillBlank(s.sentence, s.blankWord, s.itemId));
    if (i % 2 === 0) {
      exercises.push(genWordOrder(s.sentence, s.itemId, seed + 100 + i));
    } else {
      exercises.push(genTranslateEn2Zh(s.sentence, s.itemId));
    }
  });
  return exercises;
}
