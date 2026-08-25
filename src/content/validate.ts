// Seed content validators (Phase 3 readiness). Pure — no Prisma, no I/O — so the
// SAME checks run both as Vitest assertions and as a standalone `content:check`
// script that authors run without booting the database. The goal is to turn
// "did I author this word correctly?" into a fast, deterministic failure instead
// of a runtime surprise once the curriculum grows to hundreds of words.
//
// Imports are RELATIVE (not "@/") so `tsx scripts/content-check.ts` can run this
// without TS path-alias resolution.

import { VOCABULARY } from "./seed/vocabulary";
import { CHARACTERS } from "./seed/characters";
import type { SeedVocabulary, SeedCharacter } from "./types";
import { tonesOf } from "../domain/pinyin/tone";

export interface ContentReport {
  /** Authoring mistakes that must be fixed — fail the build/test. */
  errors: string[];
  /** Non-fatal notes (e.g. debt that should shrink over time). */
  warnings: string[];
}

// Component characters that appear in a word's `characterList` but are not yet
// seeded as full `Character` rows (with stroke/radical data). This is tracked
// debt, not an error: the curriculum currently teaches a subset of characters in
// depth. The ratchet below fails if a NEW word introduces an undefined character
// that isn't already on this list — so authoring can't silently break the
// word→character graph — while letting the existing gap be closed gradually in
// Phase 3. Shrink this list as characters gain full entries; never grow it.
export const KNOWN_UNDECOMPOSED_CHARS = new Set<string>([
  "再", "见", "习", "校", "老", "师", "朋", "友", "名", "字", "喜", "欢", "苹",
  "果", "茶", "菜", "现", "在", "忙", "也", "都", "没", "要", "能", "东", "西",
  "商", "店", "贵", "便", "宜", "价", "格", "块", "一", "二", "三", "工", "作",
  "公", "司", "供", "应", "订", "单", "质", "量", "发", "货", "付", "款", "请",
  "问", "对", "起", "关", "系",
]);

/** Non-neutral tone marks actually present in the pinyin, in order. */
function pinyinToneMarks(pinyin: string): number[] {
  // tonesOf yields 0 for a whole unmarked token; the non-zero entries are the
  // real tone marks in reading order.
  return tonesOf(pinyin).filter((t) => t !== 0);
}

/**
 * Every vocabulary entry: tone pattern has one token per character; the pinyin's
 * tone marks agree with the pattern's non-neutral tones; and at least one example
 * sentence actually contains the word (so fill-blank/context teaching works).
 */
export function checkVocabulary(vocab: SeedVocabulary[] = VOCABULARY): string[] {
  const errors: string[] = [];
  for (const v of vocab) {
    const chars = [...v.simplified];
    const pattern = v.tonePattern.split(",").filter((s) => s.length > 0);

    if (pattern.length !== chars.length) {
      errors.push(
        `${v.simplified}: tonePattern "${v.tonePattern}" has ${pattern.length} token(s) but the word has ${chars.length} character(s).`,
      );
    }

    const patternTones = pattern.map(Number);
    if (patternTones.some((n) => Number.isNaN(n) || n < 0 || n > 4)) {
      errors.push(`${v.simplified}: tonePattern "${v.tonePattern}" has a non 0-4 value.`);
    } else {
      const marks = pinyinToneMarks(v.pinyin);
      const nonNeutral = patternTones.filter((t) => t !== 0);
      if (JSON.stringify(marks) !== JSON.stringify(nonNeutral)) {
        errors.push(
          `${v.simplified}: pinyin "${v.pinyin}" tone marks [${marks.join(",")}] disagree with tonePattern non-neutral tones [${nonNeutral.join(",")}].`,
        );
      }
    }

    if (!v.examples.some((e) => e.simplified.includes(v.simplified))) {
      errors.push(
        `${v.simplified}: no example sentence contains the word (needed for context/fill-blank teaching).`,
      );
    }
  }
  return errors;
}

/** Basic character-row integrity (single hanzi, stroke count, radical, meaning). */
export function checkCharacters(chars: SeedCharacter[] = CHARACTERS): string[] {
  const errors: string[] = [];
  for (const c of chars) {
    if ([...c.hanzi].length !== 1)
      errors.push(`${c.hanzi}: Character.hanzi must be exactly one character.`);
    if (c.strokeCount <= 0) errors.push(`${c.hanzi}: missing strokeCount.`);
    if (!c.radical) errors.push(`${c.hanzi}: missing radical.`);
    if (!c.meaning) errors.push(`${c.hanzi}: missing meaning.`);
  }
  return errors;
}

/**
 * Word→character graph: every character a word decomposes into must either have
 * a full `Character` row OR be on the known-undecomposed allowlist. New authoring
 * that references a brand-new undefined character fails here.
 */
export function checkCharacterCoverage(
  vocab: SeedVocabulary[] = VOCABULARY,
  chars: SeedCharacter[] = CHARACTERS,
  allowlist: Set<string> = KNOWN_UNDECOMPOSED_CHARS,
): {
  errors: string[];
  warnings: string[];
} {
  const defined = new Set(chars.map((c) => c.hanzi));
  const errors: string[] = [];
  for (const v of vocab) {
    for (const ch of v.characterList ?? []) {
      if (!defined.has(ch) && !allowlist.has(ch)) {
        errors.push(
          `${v.simplified}: component character "${ch}" is neither a defined Character nor allowlisted. Seed it, or (temporarily) add it to KNOWN_UNDECOMPOSED_CHARS.`,
        );
      }
    }
  }

  // Encourage the debt to shrink: flag allowlist entries that are now defined.
  const warnings: string[] = [];
  for (const ch of allowlist) {
    if (defined.has(ch))
      warnings.push(
        `"${ch}" now has a Character entry — remove it from KNOWN_UNDECOMPOSED_CHARS.`,
      );
  }
  const stillMissing = [...allowlist].filter((ch) => !defined.has(ch));
  if (stillMissing.length > 0)
    warnings.push(
      `${stillMissing.length} component character(s) lack a full Character entry (tracked debt): ${stillMissing.join(" ")}`,
    );

  return { errors, warnings };
}

/** Run every content validator and aggregate the result. */
export function checkContent(): ContentReport {
  const coverage = checkCharacterCoverage();
  return {
    errors: [
      ...checkVocabulary(),
      ...checkCharacters(),
      ...coverage.errors,
    ],
    warnings: coverage.warnings,
  };
}
