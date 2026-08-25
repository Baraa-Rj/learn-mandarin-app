import { prisma } from "@/db/prisma";
import {
  buildExerciseSet,
  type LessonExerciseInput,
  type SentenceForExercise,
  type VocabForExercise,
} from "@/domain/exercises/generate";
import { gradeExercise } from "@/domain/exercises/grade";
import type { Exercise } from "@/domain/exercises/types";
import {
  difficultyFor,
  type Difficulty,
} from "@/domain/exercises/difficulty";
import { newCardState } from "@/domain/srs/scheduler";
import { XP } from "@/domain/gamification/xp";
import { recordMistake, resolveMistakes } from "./mistakes";
import { recordActivity } from "./gamification";
import { recordSkillAttempt } from "./skills";

/** Stable per-lesson seed so the client and server generate the same set. */
function seedFromSlug(slug: string): number {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h || 1;
}

async function lessonExerciseInput(
  lessonId: string,
): Promise<LessonExerciseInput> {
  const items = await prisma.lessonItem.findMany({
    where: { lessonId, itemType: "vocabulary" },
    orderBy: { order: "asc" },
    include: { vocabulary: { include: { sentences: true } } },
  });

  const vocab: VocabForExercise[] = [];
  const sentences: LessonExerciseInput["sentences"] = [];

  for (const it of items) {
    const v = it.vocabulary;
    if (!v) continue;
    vocab.push({
      id: v.id,
      simplified: v.simplified,
      pinyin: v.pinyin,
      definition: v.definition,
    });
    const s = v.sentences[0];
    if (s && s.simplified.includes(v.simplified)) {
      const sentence: SentenceForExercise = {
        id: s.id,
        simplified: s.simplified,
        pinyin: s.pinyin,
        english: s.english,
      };
      sentences.push({ itemId: s.id, blankWord: v.simplified, sentence });
    }
  }

  return { vocab, sentences };
}

export interface PracticeSet {
  lessonId: string;
  slug: string;
  title: string;
  seed: number;
  exercises: Exercise[];
}

export async function buildLessonPractice(
  slug: string,
  difficulty: Difficulty = "core",
): Promise<PracticeSet | null> {
  const lesson = await prisma.lesson.findUnique({ where: { slug } });
  if (!lesson) return null;
  const input = await lessonExerciseInput(lesson.id);
  if (input.vocab.length === 0) return null;
  const seed = seedFromSlug(slug);
  return {
    lessonId: lesson.id,
    slug,
    title: lesson.title,
    seed,
    exercises: buildExerciseSet(input, seed, difficulty),
  };
}

/**
 * Choose the adaptive difficulty for this learner (§20) from their rolling
 * accuracy across the skills that practice trains. Deterministic given the
 * stored skill state; the page uses it to build the set and the client echoes it
 * back at grade time so the rebuilt set matches.
 */
export async function getPracticeDifficulty(userId: string): Promise<Difficulty> {
  const skills = await prisma.skill.findMany({
    where: { userId, key: { in: ["vocabulary", "grammar", "production"] } },
    select: { attempts: true, correct: true },
  });
  const attempts = skills.reduce((n, s) => n + s.attempts, 0);
  const correct = skills.reduce((n, s) => n + s.correct, 0);
  const accuracy = attempts > 0 ? (correct / attempts) * 100 : 0;
  return difficultyFor({ attempts, accuracy });
}

/** Client-safe exercise: strips the answer so it can't be read from the wire. */
export type ClientExercise = Omit<
  Exercise,
  "answer" | "answerIndex" | "acceptable"
> & { answerIndex?: never };

export function toClientExercise(ex: Exercise): Record<string, unknown> {
  const clone = { ...ex } as Record<string, unknown>;
  delete clone.answer;
  delete clone.answerIndex;
  delete clone.acceptable;
  // sound_to_char's written prompt IS the answer — the learner must identify it
  // from audio alone, so never ship the prompt for that variant.
  if (ex.kind === "mcq" && ex.variant === "sound_to_char") {
    delete clone.prompt;
  }
  return clone;
}

/**
 * Authoritative grading: rebuild the deterministic set on the server, grade the
 * response, and on failure record a mistake AND ensure the item is in the SRS
 * deck — closing the Learn→Fail→Correct→Review loop (§57).
 */
export async function gradeLessonExercise(
  userId: string,
  slug: string,
  exerciseId: string,
  response: string,
  difficulty: Difficulty = "core",
) {
  // Rebuild with the SAME difficulty the client was served so the exercise id
  // resolves to the identical exercise (authoritative grading, §20).
  const set = await buildLessonPractice(slug, difficulty);
  if (!set) throw new Error("Practice set not found");
  const exercise = set.exercises.find((e) => e.id === exerciseId);
  if (!exercise) throw new Error("Exercise not found");

  const result = gradeExercise(exercise, response);

  // Feed the result into the skill this exercise trains so the weakness
  // dashboard (§34) and the adaptive signal (§20) actually respond to practice.
  // "tones" is tracked as its own micro-skill (§25), separate from pronunciation.
  const microSkills = new Set(["production", "tones"]);
  await recordSkillAttempt(
    userId,
    exercise.skill,
    result.correct,
    microSkills.has(exercise.skill) ? "micro" : "macro",
  );

  if (!result.correct && result.mistake) {
    await recordMistake(userId, {
      type: result.mistake.type,
      pattern: result.mistake.pattern,
      itemType: exercise.itemRef.itemType,
      itemId: exercise.itemRef.itemId,
      exampleWrong: response,
      exampleRight: result.expected,
      source: "exercise",
    });

    // Make sure the underlying vocab is in review so the learner sees it again.
    // Tone ID is ear-training, so it re-surfaces on the listening dimension.
    if (exercise.itemRef.itemType === "vocabulary") {
      const dimension = exercise.kind === "tone_id" ? "listening" : "recall";
      await ensureReviewCard(userId, "vocabulary", exercise.itemRef.itemId, dimension);
    }
  } else if (result.correct && exercise.kind !== "mcq") {
    // Resolve by the pattern the mistake was recorded under: tone mistakes key on
    // the hanzi, everything else on the expected answer text.
    const pattern = exercise.kind === "tone_id" ? exercise.hanzi : result.expected;
    await resolveMistakes(userId, pattern);
  }

  // XP for a correct answer only (wrong answers earn 0). One stable refId per
  // exercise: a wrong attempt records 0, a later correct retry upgrades it to the
  // full amount once (Mistake→Retry→Mastery), and re-running the lesson can't
  // re-farm it (awardXp is best-amount-wins, §7).
  const feedback = await recordActivity(
    userId,
    "practice",
    `${slug}:${exerciseId}`,
    result.correct ? XP.practiceCorrect : 0,
    { countsAsStudy: true },
  );

  return { ...result, feedback };
}

async function ensureReviewCard(
  userId: string,
  itemType: string,
  itemId: string,
  dimension: string,
) {
  const existing = await prisma.reviewCard.findUnique({
    where: { userId_itemType_itemId_dimension: { userId, itemType, itemId, dimension } },
  });
  if (existing) return;
  const s = newCardState();
  await prisma.reviewCard.create({
    data: {
      userId,
      itemType,
      itemId,
      dimension,
      due: s.due,
      stability: s.stability,
      difficulty: s.difficulty,
      elapsedDays: s.elapsedDays,
      scheduledDays: s.scheduledDays,
      reps: s.reps,
      lapses: s.lapses,
      learningSteps: s.learningSteps,
      state: s.state,
      lastReview: s.lastReview,
    },
  });
}
