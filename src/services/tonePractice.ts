import { prisma } from "@/db/prisma";
import {
  genToneId,
  genToneSequence,
  interleave,
  type VocabForExercise,
} from "@/domain/exercises/generate";
import { gradeExercise } from "@/domain/exercises/grade";
import type { Exercise } from "@/domain/exercises/types";
import { XP } from "@/domain/gamification/xp";
import { weakTones } from "./weakness";
import {
  recordMistakeWithReview,
  resolveMistakesForItem,
} from "./mistakes";
import { recordActivity } from "./gamification";
import { recordSkillAttempt } from "./skills";
import { toClientExercise } from "./practice";

// Dedicated tone practice (Phase 2). Weakness decides *which* tones/words to
// drill (weakTones); the existing exercise engine decides *how* (tone_id for
// single syllables, tone_sequence for words). No new scheduling, no new grading
// path — authoritative grading regenerates the exercise deterministically from
// its id. Honest: this is tone *recognition*, not production/phonetic analysis.

function parseTones(tonePattern: string | null): number[] {
  return (tonePattern ?? "")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n));
}

function toVocabForExercise(v: {
  id: string;
  simplified: string;
  pinyin: string;
  definition: string;
  tonePattern: string;
}): VocabForExercise {
  return {
    id: v.id,
    simplified: v.simplified,
    pinyin: v.pinyin,
    definition: v.definition,
    tonePattern: v.tonePattern,
  };
}

/** A single tone exercise for a vocabulary row, or null if it can't form one. */
function toneExerciseFor(v: VocabForExercise): Exercise | null {
  return [...v.simplified].length === 1
    ? genToneId(v)
    : genToneSequence(v);
}

export interface ToneSet {
  exercises: Exercise[];
  /** The tones the learner is currently weakest on (for UI framing). */
  weakTones: number[];
}

/**
 * Build a tone-recognition set, weighted toward the learner's weak tones. Words
 * whose tone pattern contains a weak tone come first (weighted by how weak);
 * the rest fill in for coverage. Deterministic per (learner weakness, content).
 */
export async function buildTonePractice(
  userId: string,
  limit = 10,
): Promise<ToneSet> {
  const [weak, vocab] = await Promise.all([
    weakTones(userId),
    prisma.vocabulary.findMany({
      select: {
        id: true,
        simplified: true,
        pinyin: true,
        definition: true,
        tonePattern: true,
      },
      orderBy: { frequencyRank: "asc" },
      take: 200,
    }),
  ]);

  const weightByTone = new Map(weak.map((w) => [w.tone, w.count]));

  const scored: { ex: Exercise; weight: number }[] = [];
  for (const v of vocab) {
    const ex = toneExerciseFor(toVocabForExercise(v));
    if (!ex) continue;
    const weight = parseTones(v.tonePattern).reduce(
      (s, t) => s + (weightByTone.get(t) ?? 0),
      0,
    );
    scored.push({ ex, weight });
  }

  // Weak-tone words first; stable within equal weight so a fresh learner (all
  // zero) gets the high-frequency spread the seed already orders by.
  scored.sort((a, b) => b.weight - a.weight);
  const chosen = scored.slice(0, limit).map((s) => s.ex);

  // Interleave tone_id vs tone_sequence so it doesn't become a block of one.
  return {
    exercises: interleave(chosen, 7),
    weakTones: weak.map((w) => w.tone),
  };
}

/** Client-safe tone set (answers stripped). */
export async function buildClientToneSet(userId: string, limit = 10) {
  const set = await buildTonePractice(userId, limit);
  return {
    weakTones: set.weakTones,
    exercises: set.exercises.map(toClientExercise),
  };
}

/**
 * Authoritative tone grading. Rebuilds the exact exercise from its id (tone
 * exercises are deterministic per word), grades it, updates the tones skill, and
 * routes any miss through the shared mistake→review pipeline on the listening
 * dimension (§57) — same loop as every other surface.
 */
export async function gradeToneExercise(
  userId: string,
  exerciseId: string,
  response: string,
) {
  const vocabId = exerciseId.startsWith("toneseq-")
    ? exerciseId.slice("toneseq-".length)
    : exerciseId.startsWith("tone-")
      ? exerciseId.slice("tone-".length)
      : null;
  if (!vocabId) throw new Error("Unknown tone exercise");

  const v = await prisma.vocabulary.findUnique({ where: { id: vocabId } });
  if (!v) throw new Error("Vocabulary not found");

  const exercise = toneExerciseFor(toVocabForExercise(v));
  if (!exercise || exercise.id !== exerciseId) {
    throw new Error("Tone exercise could not be rebuilt");
  }

  const result = gradeExercise(exercise, response);

  await recordSkillAttempt(userId, "tones", result.correct, "micro");

  if (!result.correct && result.mistake) {
    await recordMistakeWithReview(
      userId,
      {
        type: "tone",
        itemType: "vocabulary",
        itemId: v.id,
        targetTone: result.mistake.targetTone,
        exampleWrong: response,
        exampleRight: result.expected,
        source: "exercise",
      },
      { reviewDimension: "listening" },
    );
  } else if (result.correct) {
    await resolveMistakesForItem(userId, "vocabulary", v.id, "tone");
  }

  const feedback = await recordActivity(
    userId,
    "practice",
    `tone:${exerciseId}`,
    result.correct ? XP.practiceCorrect : 0,
    { countsAsStudy: true },
  );

  return { ...result, feedback };
}
