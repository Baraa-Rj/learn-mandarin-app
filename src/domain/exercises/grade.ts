import type { Exercise, GradeResult } from "./types";
import { matchesAnswer, normalizeAnswer } from "./answer";

/**
 * Normalize a Chinese/text answer for comparison. Delegates to the shared
 * {@link normalizeAnswer} so MCQ/listening comparison and translation grading
 * agree on what "the same answer" means (whitespace, punctuation, full/half
 * width). Re-exported under the historical name for existing call sites.
 */
export function normalize(text: string): string {
  return normalizeAnswer(text);
}

export function gradeExercise(
  exercise: Exercise,
  response: string,
): GradeResult {
  const normalizedResponse = normalize(response);

  switch (exercise.kind) {
    case "mcq": {
      // Response is the chosen index (as string) or the choice text.
      const asIndex = Number.parseInt(response, 10);
      const chosenText = Number.isNaN(asIndex)
        ? response
        : exercise.choices[asIndex];
      const correct =
        (!Number.isNaN(asIndex) && asIndex === exercise.answerIndex) ||
        normalize(chosenText ?? "") ===
          normalize(exercise.choices[exercise.answerIndex]);
      return {
        correct,
        expected: exercise.choices[exercise.answerIndex],
        normalizedResponse,
        // The item (exercise.itemRef) is the identity; skill is the category.
        mistake: correct ? undefined : { type: exercise.skill },
      };
    }

    case "fill_blank": {
      const correct = matchesAnswer(response, exercise.answer);
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct ? undefined : { type: "vocabulary" },
      };
    }

    case "word_order": {
      const correct = normalize(exercise.answer) === normalizedResponse;
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct ? undefined : { type: "word_order" },
      };
    }

    case "tone_id": {
      const correct = normalize(exercise.answer) === normalizedResponse;
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        // Tone weakness is tracked by target tone, not just by word (§34).
        mistake: correct
          ? undefined
          : { type: "tone", targetTone: Number(exercise.answer) },
      };
    }

    case "tone_sequence": {
      // Answer is a comma-joined tone sequence, e.g. "2,2". Compare digit lists
      // so "2, 2" / "2,2" / "2 2" all match.
      const norm = (s: string) => s.replace(/[^0-4]/g, "");
      const correct = norm(response) === norm(exercise.answer);
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct
          ? undefined
          : { type: "tone", targetTone: exercise.tones[0] },
      };
    }

    case "translate": {
      // Principled matching: normalization + documented variants (§9,§10).
      const correct = matchesAnswer(
        response,
        exercise.answer,
        exercise.acceptable ?? [],
      );
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct
          ? undefined
          : {
              type:
                exercise.direction === "en2zh" ? "production" : "comprehension",
            },
      };
    }
  }
}
