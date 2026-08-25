import type {
  Exercise,
  FillBlankExercise,
  McqExercise,
  TranslateExercise,
  WordOrderExercise,
} from "./types";
import type { Difficulty } from "./difficulty";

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
  const distractors = seededShuffle(
    pool.filter((v) => v.id !== target.id),
    rng,
  )
    .slice(0, 3)
    .map((v) => v.definition);
  const choices = seededShuffle([target.definition, ...distractors], rng);
  return {
    id: `mcq-${target.id}`,
    kind: "mcq",
    skill: "vocabulary",
    itemRef: { itemType: "vocabulary", itemId: target.id },
    instruction: "What does this word mean?",
    prompt: target.simplified,
    promptPinyin: target.pinyin,
    choices,
    answerIndex: choices.indexOf(target.definition),
  };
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
export function buildExerciseSet(
  input: LessonExerciseInput,
  seed = 1,
  difficulty: Difficulty = "core",
): Exercise[] {
  const exercises: Exercise[] = [];

  if (difficulty === "supported") {
    input.vocab.forEach((v, i) => {
      exercises.push(genMcqMeaning(v, input.vocab, seed + i));
    });
    input.sentences.forEach((s, i) => {
      exercises.push(genFillBlank(s.sentence, s.blankWord, s.itemId));
      exercises.push(genWordOrder(s.sentence, s.itemId, seed + 100 + i));
    });
    return exercises;
  }

  if (difficulty === "stretch") {
    // Recognition is easy for a strong learner — only a few MCQs to warm up.
    const mcqCount = Math.max(1, Math.ceil(input.vocab.length / 3));
    input.vocab.forEach((v, i) => {
      if (i < mcqCount) exercises.push(genMcqMeaning(v, input.vocab, seed + i));
    });
    input.sentences.forEach((s, i) => {
      exercises.push(genFillBlank(s.sentence, s.blankWord, s.itemId));
      exercises.push(genWordOrder(s.sentence, s.itemId, seed + 100 + i));
      exercises.push(genTranslateEn2Zh(s.sentence, s.itemId));
    });
    return exercises;
  }

  // core (default) — unchanged balanced mix.
  input.vocab.forEach((v, i) => {
    exercises.push(genMcqMeaning(v, input.vocab, seed + i));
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
