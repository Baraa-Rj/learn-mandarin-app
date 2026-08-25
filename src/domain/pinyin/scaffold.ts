import type { PinyinMode } from "@/domain/profile/types";

// Pinyin as a *scaffold* (§7): a support wheel that fades as the learner moves
// toward reading characters directly. This is distinct from pinyin that is the
// exercise's *target* or *stimulus* (e.g. the pinyin→character prompt, or the
// toneless pinyin in a tone drill), which must always show regardless of mode —
// otherwise the exercise is unanswerable. Keep the two concepts separate so
// choosing "never" fades scaffolding without breaking pinyin-focused exercises.

/**
 * Whether scaffolding pinyin should be visible right now for the given mode.
 * - always:      shown
 * - on_request:  shown only once the learner reveals it
 * - never:       hidden
 */
export function showScaffoldPinyin(
  mode: PinyinMode,
  revealed = false,
): boolean {
  return mode === "always" || (mode === "on_request" && revealed);
}

/** Whether the learner can toggle scaffolding pinyin into view. */
export function pinyinToggleable(mode: PinyinMode): boolean {
  return mode === "on_request";
}
