// Exercise engine types (§14). Exercises are plain data generated from content,
// graded by pure functions. Free-production and nuanced translation grading are
// handled by the AI tutor in M9; here we cover deterministic types.

export type ExerciseKind =
  | "mcq"
  | "fill_blank"
  | "word_order"
  | "translate";

export interface BaseExercise {
  id: string;
  kind: ExerciseKind;
  /** Skill this exercise trains, for weakness tracking (§34). */
  skill: string;
  /** Reference back to source content for mistake attribution. */
  itemRef: { itemType: string; itemId: string };
  instruction: string;
}

export interface McqExercise extends BaseExercise {
  kind: "mcq";
  prompt: string;
  promptPinyin?: string;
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

export type Exercise =
  | McqExercise
  | FillBlankExercise
  | WordOrderExercise
  | TranslateExercise;

export interface GradeResult {
  correct: boolean;
  expected: string;
  normalizedResponse: string;
  /** Populated on failure so a Mistake can be recorded (§33). */
  mistake?: { type: string; pattern: string };
}
