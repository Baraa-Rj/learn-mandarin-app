import { XP } from "@/domain/gamification/xp";
import { dayKey } from "@/domain/gamification/day";
import type { GameFeedback } from "@/domain/gamification/events";
import { recordMistakeWithReview } from "./mistakes";
import { recordSkillAttempt } from "./skills";
import { recordActivity } from "./gamification";

export interface SpeakingAttemptInput {
  correct: boolean;
  /** The phrase practiced (hanzi) — keys XP idempotency and logs the mistake. */
  phrase?: string;
  /** The underlying learning item, so a missed phrase re-enters review (§57). */
  itemType?: "vocabulary" | "sentence";
  itemId?: string;
}

/**
 * Record a speaking attempt. Updates speaking + pronunciation skills, grants XP
 * once per phrase/day (anti-farming), and — on a miss tied to a known item —
 * records an item-specific mistake and ensures it is in the review deck, so
 * speaking failures reach FSRS like every other surface (§57).
 *
 * Note: correctness here is ASR comparison, not phonetic/tone analysis (§6,§13).
 */
export async function recordSpeakingAttempt(
  userId: string,
  input: SpeakingAttemptInput,
  now: Date = new Date(),
): Promise<{ feedback: GameFeedback; reviewed: boolean }> {
  await recordSkillAttempt(userId, "speaking", input.correct);
  await recordSkillAttempt(userId, "pronunciation", input.correct);

  let reviewed = false;
  if (!input.correct && input.itemType && input.itemId) {
    const res = await recordMistakeWithReview(userId, {
      type: "production",
      itemType: input.itemType,
      itemId: input.itemId,
      exampleRight: input.phrase,
      source: "exercise",
    });
    reviewed = res.reviewed;
  }

  const key = input.phrase ? input.phrase : "attempt";
  const feedback = await recordActivity(
    userId,
    "speak",
    `${key}:${dayKey(now)}`,
    input.correct ? XP.speakCorrect : 0,
    { countsAsStudy: true, now },
  );

  return { feedback, reviewed };
}
