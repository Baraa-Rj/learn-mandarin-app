// Pure hanzi drill generation + grading (§8, component-based method). Deterministic
// (seeded) so choices are stable, and grading compares against the character's
// canonical fields — never client-claimed correctness.

import { mulberry32, seededShuffle } from "@/domain/exercises/generate";
import { normalize } from "@/domain/exercises/grade";

export type HanziDrillType = "recognize" | "produce" | "build";

export interface HanziLite {
  hanzi: string;
  pinyin: string;
  meaning: string;
  components: string[];
}

function uniq<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}

/** Recognize: show the character, choose its meaning. */
export function meaningChoices(
  target: HanziLite,
  pool: HanziLite[],
  seed: number,
  count = 4,
): string[] {
  const rng = mulberry32(seed);
  const distractors = uniq(
    seededShuffle(
      pool.filter((p) => p.meaning !== target.meaning),
      rng,
    ).map((p) => p.meaning),
  ).slice(0, count - 1);
  return seededShuffle(uniq([target.meaning, ...distractors]), rng);
}

/**
 * Produce: show the meaning, choose the character. Distractors prefer look-alikes
 * that SHARE a component with the target (e.g. 好 / 妈 / 女) — pedagogically the
 * hard, useful confusions.
 */
export function hanziChoices(
  target: HanziLite,
  pool: HanziLite[],
  seed: number,
  count = 4,
): string[] {
  const rng = mulberry32(seed);
  const others = pool.filter((p) => p.hanzi !== target.hanzi);
  const lookAlikes = others.filter((p) =>
    p.components.some((c) => target.components.includes(c)),
  );
  const rest = others.filter((p) => !lookAlikes.includes(p));
  const ranked = [
    ...seededShuffle(lookAlikes, rng),
    ...seededShuffle(rest, rng),
  ].map((p) => p.hanzi);
  const distractors = uniq(ranked).slice(0, count - 1);
  return seededShuffle(uniq([target.hanzi, ...distractors]), rng);
}

/**
 * Build: given the character, pick its components from a set of its real
 * components plus a couple of distractor components drawn from other characters.
 */
export function buildTokens(
  target: HanziLite,
  pool: HanziLite[],
  seed: number,
  distractorCount = 2,
): string[] {
  const rng = mulberry32(seed);
  const otherComponents = uniq(
    pool.flatMap((p) => p.components).filter((c) => !target.components.includes(c)),
  );
  const distractors = seededShuffle(otherComponents, rng).slice(0, distractorCount);
  return seededShuffle(uniq([...target.components, ...distractors]), rng);
}

function sameMultiset(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].map((s) => s.trim()).sort();
  const sb = [...b].map((s) => s.trim()).sort();
  return sa.every((v, i) => v === sb[i]);
}

export interface HanziGrade {
  correct: boolean;
  expected: string;
}

/**
 * Authoritative grade against the character's canonical fields.
 * - recognize: response is the chosen meaning.
 * - produce: response is the chosen character.
 * - build: response is the selected components joined by ",".
 */
export function gradeHanzi(
  type: HanziDrillType,
  char: HanziLite,
  response: string,
): HanziGrade {
  switch (type) {
    case "recognize":
      return {
        correct: normalize(response) === normalize(char.meaning),
        expected: char.meaning,
      };
    case "produce":
      return {
        correct: response.trim() === char.hanzi,
        expected: char.hanzi,
      };
    case "build": {
      const picked = response.split(",").map((s) => s.trim()).filter(Boolean);
      return {
        correct: sameMultiset(picked, char.components),
        expected: char.components.join(" + "),
      };
    }
  }
}
