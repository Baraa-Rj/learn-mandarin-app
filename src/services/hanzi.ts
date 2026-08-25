import type { Character } from "@prisma/client";
import { prisma } from "@/db/prisma";
import { parseStringList } from "@/domain/content/json";
import { newCardState } from "@/domain/srs/scheduler";
import {
  buildTokens,
  gradeHanzi,
  hanziChoices,
  meaningChoices,
  type HanziDrillType,
  type HanziLite,
} from "@/domain/hanzi/drills";
import { radicalGloss } from "@/domain/hanzi/radicals";
import type {
  HanziCard,
  HanziSession,
  HanziStep,
} from "@/domain/hanzi/types";
import type { GameFeedback } from "@/domain/gamification/events";
import { dayKey } from "@/domain/gamification/day";
import { recordActivity } from "./gamification";
import { recordMistake } from "./mistakes";
import { recordSkillAttempt } from "./skills";

const SESSION_SIZE = 6;

// XP per drill type (correct answers only; wrong = 0). Modest — recognition is
// the easiest, production/structure earn a bit more.
const HANZI_XP: Record<HanziDrillType, number> = {
  recognize: 6,
  produce: 8,
  build: 8,
};

function toLite(c: Character): HanziLite {
  return {
    hanzi: c.hanzi,
    pinyin: c.pinyin,
    meaning: c.meaning,
    components: parseStringList(c.components),
  };
}

/** Stable numeric seed from a string (so choices are reproducible per char). */
function seedFrom(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h || 1;
}

/**
 * Build a component-based hanzi session for the learner (§8). Prefers characters
 * not yet in the SRS deck (new), ordered by frequency, then fills with familiar
 * ones for interleaved review. Answers are withheld; grading is server-side.
 */
export async function buildHanziSession(userId: string): Promise<HanziSession> {
  const all = await prisma.character.findMany({
    orderBy: { frequencyRank: "asc" },
  });
  if (all.length === 0) return { steps: [], characters: 0 };

  const seenCards = await prisma.reviewCard.findMany({
    where: { userId, itemType: "character" },
    select: { itemId: true },
    distinct: ["itemId"],
  });
  const seen = new Set(seenCards.map((r) => r.itemId));

  const fresh = all.filter((c) => !seen.has(c.id));
  const familiar = all.filter((c) => seen.has(c.id));
  const chosen = [...fresh, ...familiar].slice(0, SESSION_SIZE);

  // Meaning lookup so a component that IS a full character shows its meaning.
  const meaningByHanzi = new Map(all.map((c) => [c.hanzi, c.meaning]));
  const pool: HanziLite[] = all.map(toLite);

  const card = (c: Character): HanziCard => {
    const comps = parseStringList(c.components);
    return {
      id: c.id,
      hanzi: c.hanzi,
      pinyin: c.pinyin,
      tone: c.tone,
      meaning: c.meaning,
      radical: c.radical,
      strokeCount: c.strokeCount,
      words: parseStringList(c.commonWords),
      components: comps.map((comp) => ({
        comp,
        gloss: radicalGloss(comp) || meaningByHanzi.get(comp) || "",
      })),
    };
  };

  const steps: HanziStep[] = [];

  // Phase 1 — introduce + recognize each character.
  for (const c of chosen) {
    const lite = toLite(c);
    steps.push({ kind: "study", char: card(c) });
    steps.push({
      kind: "recognize",
      charId: c.id,
      hanzi: c.hanzi,
      pinyin: c.pinyin,
      choices: meaningChoices(lite, pool, seedFrom(c.id + "r")),
    });
  }

  // Phase 2 — produce (meaning → character), interleaved across characters.
  for (const c of chosen) {
    const lite = toLite(c);
    steps.push({
      kind: "produce",
      charId: c.id,
      meaning: c.meaning,
      pinyin: c.pinyin,
      choices: hanziChoices(lite, pool, seedFrom(c.id + "p")),
    });
  }

  // Phase 3 — build from components (only for multi-component characters).
  for (const c of chosen) {
    const lite = toLite(c);
    if (lite.components.length < 2) continue;
    steps.push({
      kind: "build",
      charId: c.id,
      hanzi: c.hanzi,
      meaning: c.meaning,
      tokens: buildTokens(lite, pool, seedFrom(c.id + "b")),
      count: lite.components.length,
    });
  }

  return { steps, characters: chosen.length };
}

async function ensureCharacterCard(
  userId: string,
  itemId: string,
  dimension: string,
) {
  const existing = await prisma.reviewCard.findUnique({
    where: {
      userId_itemType_itemId_dimension: {
        userId,
        itemType: "character",
        itemId,
        dimension,
      },
    },
  });
  if (existing) return;
  const s = newCardState();
  await prisma.reviewCard.create({
    data: {
      userId,
      itemType: "character",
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

export interface HanziGradeResult {
  correct: boolean;
  expected: string;
  feedback: GameFeedback;
}

/**
 * Authoritative grade for a hanzi drill. Grades against the character's canonical
 * fields, feeds the reading skill, closes the mistake→review loop (§57), and
 * awards XP (once per character/drill/day; retries upgrade, no farming).
 */
export async function gradeHanziDrill(
  userId: string,
  charId: string,
  drillType: HanziDrillType,
  response: string,
): Promise<HanziGradeResult> {
  const c = await prisma.character.findUnique({ where: { id: charId } });
  if (!c) throw new Error("Character not found");

  const { correct, expected } = gradeHanzi(drillType, toLite(c), response);

  // Recognizing/producing characters is reading practice (§28,§34).
  await recordSkillAttempt(userId, "reading", correct);

  // Seed the SRS deck: recognition for recognize, production for produce/build.
  const dimension = drillType === "recognize" ? "recognition" : "production";
  await ensureCharacterCard(userId, charId, dimension);

  if (!correct) {
    await recordMistake(userId, {
      type: "character",
      pattern: c.hanzi,
      itemType: "character",
      itemId: c.id,
      exampleWrong: response,
      exampleRight: expected,
      source: "exercise",
    });
  }

  const now = new Date();
  const feedback = await recordActivity(
    userId,
    "hanzi",
    `${charId}:${drillType}:${dayKey(now)}`,
    correct ? HANZI_XP[drillType] : 0,
    { countsAsStudy: true, now },
  );

  return { correct, expected, feedback };
}
