// Pure pinyin/tone utilities (§5,§6). No I/O. These power the Mandarin-specific
// exercise types (tone identification, tone sequence) and any UI that needs to
// show toneless pinyin without leaking the answer. Kept dependency-free and
// fully unit-tested so the pedagogy can trust them.

/** Tone number → human label + contour glyph, for prompts and choices. */
export const TONE_INFO: Record<number, { label: string; contour: string; hint: string }> = {
  0: { label: "Neutral", contour: "·", hint: "light & quick" },
  1: { label: "1st", contour: "ˉ", hint: "high & flat" },
  2: { label: "2nd", contour: "ˊ", hint: "rising" },
  3: { label: "3rd", contour: "ˇ", hint: "dip then rise" },
  4: { label: "4th", contour: "ˋ", hint: "sharp falling" },
};

// Accented vowel → [base vowel, tone number]. Covers a e i o u ü and the
// syllabic nasals (ń ň ǹ) that carry tone marks in pinyin like "ǹg"/"ń".
const TONE_MARKS: Record<string, [string, number]> = {
  ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4],
  ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4],
  ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4],
  ǖ: ["ü", 1], ǘ: ["ü", 2], ǚ: ["ü", 3], ǜ: ["ü", 4],
  ń: ["n", 2], ň: ["n", 3], ǹ: ["n", 4],
  "ḿ": ["m", 2],
};

/**
 * The tone of a single pinyin syllable, 0 for neutral. Returns the first tone
 * mark found (a well-formed syllable carries at most one). Case-insensitive.
 */
export function toneOfSyllable(syllable: string): number {
  for (const ch of syllable.toLowerCase()) {
    const mark = TONE_MARKS[ch];
    if (mark) return mark[1];
  }
  return 0;
}

/** Remove tone marks, mapping accented vowels back to their base letter. */
export function stripToneMarks(pinyin: string): string {
  let out = "";
  for (const ch of pinyin) {
    const lower = ch.toLowerCase();
    const mark = TONE_MARKS[lower];
    if (mark) {
      // Preserve original case for the base vowel.
      out += ch === lower ? mark[0] : mark[0].toUpperCase();
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * The tone of each accented vowel-cluster in order — the tone *sequence* of a
 * word. Each tone mark marks one syllable; a syllable with no mark contributes a
 * neutral tone only when it forms its own space-separated token, so we segment on
 * whitespace/apostrophes first and fall back to per-mark scanning within a token.
 *
 * For the common case (single syllable, or space-separated syllables) this is
 * exact; for run-together multi-syllable pinyin ("píngguǒ") it counts one tone
 * per mark, which is correct as long as every non-neutral syllable is marked.
 */
export function tonesOf(pinyin: string): number[] {
  const tokens = pinyin.trim().split(/[\s'’]+/).filter(Boolean);
  const tones: number[] = [];
  for (const token of tokens) {
    const marks: number[] = [];
    for (const ch of token.toLowerCase()) {
      const m = TONE_MARKS[ch];
      if (m) marks.push(m[1]);
    }
    if (marks.length === 0) {
      // A whole token with no mark is a single neutral syllable (e.g. "ma").
      tones.push(0);
    } else {
      tones.push(...marks);
    }
  }
  return tones;
}
