import type { Exercise } from "./types";

// When audio may be offered for an exercise (§16). The exercise engine — not the
// UI — decides whether audio is the target, harmless reinforcement, or would give
// the answer away. This keeps audio from trivializing a task that tests reading.
//   target: audio IS the stimulus — the learner must hear it to answer.
//   always: hearing it doesn't reveal the answer — offer any time.
//   after:  audio would reveal the answer — only after the learner has answered.
//   none:   no useful/safe audio for this exercise.
export type AudioWhen = "target" | "always" | "after" | "none";

export interface ExerciseAudio {
  /** Text TTS should speak. Empty when `when` is "none". */
  text: string;
  when: AudioWhen;
}

/** The audio policy for an exercise (§16). Pure. */
export function exerciseAudio(ex: Exercise): ExerciseAudio {
  switch (ex.kind) {
    case "mcq":
      switch (ex.variant) {
        case "sound_to_char":
          // Hearing the word is the whole task.
          return { text: ex.audioText ?? ex.prompt, when: "target" };
        case "meaning":
          // Hearing the word doesn't reveal its English meaning.
          return { text: ex.prompt, when: "always" };
        case "char_to_pinyin":
        case "pinyin_to_char":
          // Audio would speak the pinyin/character being asked for.
          return { text: ex.prompt, when: "after" };
      }
      return { text: "", when: "none" };
    case "tone_id":
    case "tone_sequence":
      return { text: ex.audioText, when: "target" };
    case "fill_blank":
      // The spoken word is the missing answer.
      return { text: ex.answer, when: "after" };
    case "word_order":
    case "translate":
      return { text: ex.answer, when: "after" };
  }
}
