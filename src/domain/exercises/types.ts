// Exercise engine types (§14). Exercises are plain data generated from content,
// graded by pure functions. Free-production and nuanced translation grading are
// handled by the AI tutor in M9; here we cover deterministic types.

export type ExerciseKind =
  | "mcq"
  | "fill_blank"
  | "word_order"
  | "translate"
  | "tone_id"
  | "tone_sequence";

export interface BaseExercise {
  id: string;
  kind: ExerciseKind;
  /** Skill this exercise trains, for weakness tracking (§34). */
  skill: string;
  /** Reference back to source content for mistake attribution. */
  itemRef: { itemType: string; itemId: string };
  instruction: string;
}

/**
 * Recognition MCQ variants (§5,§8). One shape, several directions, so the UI can
 * style the prompt/choices and decide whether to play audio:
 *  - meaning:        hanzi → English meaning
 *  - pinyin_to_char: pinyin → hanzi
 *  - char_to_pinyin: hanzi → pinyin
 *  - sound_to_char:  audio → hanzi (prompt hidden; learner hears it)
 */
export type McqVariant =
  | "meaning"
  | "pinyin_to_char"
  | "char_to_pinyin"
  | "sound_to_char";

export interface McqExercise extends BaseExercise {
  kind: "mcq";
  variant: McqVariant;
  prompt: string;
  promptPinyin?: string;
  /** For sound_to_char: what TTS speaks. The written prompt is withheld. */
  audioText?: string;
  choices: string[];
  answerIndex: number;
}

export interface FillBlankExercise extends BaseExercise {
  kind: "fill_blank";
  /** Sentence with the blank marked as ___ */
  sentence: string;
  pinyin?: string;
  english: string;
  answer: string; // the missing word
}

export interface WordOrderExercise extends BaseExercise {
  kind: "word_order";
  /** Shuffled tokens the learner arranges. */
  tokens: string[];
  answer: string; // correct joined sentence
  english: string;
}

export interface TranslateExercise extends BaseExercise {
  kind: "translate";
  source: string;
  direction: "en2zh" | "zh2en";
  answer: string;
  acceptable?: string[]; // alternative correct answers
}

/**
 * Tone identification (§6): hear a single syllable and pick its tone. The toned
 * pinyin is deliberately withheld from the client (it would give the tone away);
 * the learner sees the hanzi + toneless pinyin and hears the audio. `answer` is
 * the tone number as a string ("0" neutral … "4"); `choices` are tone numbers.
 */
export interface ToneIdExercise extends BaseExercise {
  kind: "tone_id";
  hanzi: string;
  /** Toneless pinyin, safe to show (e.g. "ma"). */
  pinyinPlain: string;
  /** What TTS should speak — the hanzi carries the real tone. */
  audioText: string;
  choices: string[]; // tone numbers as strings, e.g. ["1","2","3","4"]
  answer: string; // the correct tone number as a string
}

/**
 * Word-level tone sequence (§6, §12 exercise C): hear a multi-syllable word and
 * pick the tone of each syllable, e.g. 学习 xuéxí → 2 → 2. Extends tone practice
 * beyond single syllables so tones stay a continuous thread, not a lesson-1 topic.
 */
export interface ToneSequenceExercise extends BaseExercise {
  kind: "tone_sequence";
  hanzi: string;
  /** Per-syllable hanzi labels (one tone picker each). */
  chars: string[];
  /** Toneless pinyin, safe to show as a scaffold (e.g. "xuexi"). */
  pinyinPlain: string;
  audioText: string;
  /** Correct tone per syllable, e.g. [2,2]. */
  tones: number[];
  answer: string; // comma-joined tones, e.g. "2,2"
}

export type Exercise =
  | McqExercise
  | FillBlankExercise
  | WordOrderExercise
  | TranslateExercise
  | ToneIdExercise
  | ToneSequenceExercise;

export interface GradeResult {
  correct: boolean;
  expected: string;
  normalizedResponse: string;
  /**
   * Populated on failure so an item-specific Mistake can be recorded (§33,§34).
   * `type` is the skill/category; the learning item itself comes from the
   * exercise's `itemRef`. `targetTone` is set for tone failures so tone weakness
   * is tracked independently of the word.
   */
  mistake?: { type: string; targetTone?: number };
}
