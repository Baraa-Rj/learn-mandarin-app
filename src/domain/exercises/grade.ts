import type { Exercise, GradeResult } from "./types";

/**
 * Normalize a Chinese/text answer for comparison: strip whitespace and common
 * CN/EN punctuation, lowercase. This makes grading robust to spacing and
 * punctuation without being so loose that wrong answers pass.
 */
export function normalize(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s]+/g, "")
    .replace(/[，。！？、,.!?；;：:'"“”‘’()（）]/g, "");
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
        mistake: correct
          ? undefined
          : { type: "recognition", pattern: exercise.skill },
      };
    }

    case "fill_blank": {
      const correct = normalize(exercise.answer) === normalizedResponse;
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct
          ? undefined
          : { type: "vocabulary", pattern: exercise.answer },
      };
    }

    case "word_order": {
      const correct = normalize(exercise.answer) === normalizedResponse;
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct
          ? undefined
          : { type: "word_order", pattern: exercise.skill },
      };
    }

    case "tone_id": {
      const correct = normalize(exercise.answer) === normalizedResponse;
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct ? undefined : { type: "tones", pattern: exercise.hanzi },
      };
    }

    case "translate": {
      const candidates = [exercise.answer, ...(exercise.acceptable ?? [])].map(
        normalize,
      );
      const correct = candidates.includes(normalizedResponse);
      return {
        correct,
        expected: exercise.answer,
        normalizedResponse,
        mistake: correct
          ? undefined
          : {
              type: exercise.direction === "en2zh" ? "production" : "comprehension",
              pattern: exercise.skill,
            },
      };
    }
  }
}
