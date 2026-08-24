import { prisma } from "@/db/prisma";
import { newCardState } from "@/domain/srs/scheduler";
import { parseStringList } from "@/domain/content/json";
import type { SeedFoundationSection } from "@/content/types";
import { introduceXp } from "@/domain/gamification/xp";
import {
  emptyFeedback,
  type GameFeedback,
} from "@/domain/gamification/events";
import { levelForXp } from "@/domain/gamification/xp";
import { recordActivity } from "./gamification";

// Which SRS dimensions to open when an item is first introduced (§35).
const DIMENSIONS_BY_TYPE: Record<string, string[]> = {
  vocabulary: ["recognition", "recall"],
  character: ["recognition"],
  grammar: ["usage"],
  listening: ["listening"],
};

/**
 * Introduce a lesson's items into the learner's SRS deck. Idempotent: existing
 * cards are left untouched, so re-studying a lesson never duplicates cards.
 * Returns how many new cards were created.
 */
export async function introduceLessonItems(
  userId: string,
  lessonId: string,
  now: Date = new Date(),
): Promise<{ created: number; feedback: GameFeedback }> {
  const items = await prisma.lessonItem.findMany({
    where: { lessonId },
    orderBy: { order: "asc" },
  });

  let created = 0;
  for (const item of items) {
    const itemId =
      item.vocabularyId ??
      item.characterId ??
      item.grammarPointId ??
      item.listeningExerciseId ??
      null;
    if (!itemId) continue;

    const dimensions = DIMENSIONS_BY_TYPE[item.itemType] ?? ["recognition"];
    for (const dimension of dimensions) {
      const existing = await prisma.reviewCard.findUnique({
        where: {
          userId_itemType_itemId_dimension: {
            userId,
            itemType: item.itemType,
            itemId,
            dimension,
          },
        },
      });
      if (existing) continue;

      const s = newCardState(now);
      await prisma.reviewCard.create({
        data: {
          userId,
          itemType: item.itemType,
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
      created += 1;
    }
  }

  // XP for starting a lesson's material, once per lesson (refId = lessonId).
  // Only when something new was actually introduced, so lessonsCompleted stays
  // meaningful for the "First Lesson" achievement.
  if (created > 0) {
    const feedback = await recordActivity(
      userId,
      "introduce",
      lessonId,
      introduceXp(created),
      { countsAsStudy: true, now },
    );
    return { created, feedback };
  }

  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { xp: true },
  });
  const info = levelForXp(profile?.xp ?? 0);
  return { created, feedback: emptyFeedback(info.totalXp, info.level, info.title) };
}

// ---- Study view ------------------------------------------------------------

export interface StudyItem {
  itemType: string;
  id: string;
  // Common display fields
  primary: string; // hanzi / word / grammar title
  pinyin?: string;
  meaning: string;
  extra?: {
    examples?: { simplified: string; pinyin: string; english: string }[];
    structure?: string;
    explanation?: string;
    strokeCount?: number;
    components?: string[];
  };
}

export interface LessonStudy {
  id: string;
  slug: string;
  title: string;
  summary: string;
  kind: string;
  foundation: SeedFoundationSection[] | null;
  items: StudyItem[];
}

export async function getLessonStudy(slug: string): Promise<LessonStudy | null> {
  const lesson = await prisma.lesson.findUnique({
    where: { slug },
    include: {
      items: {
        orderBy: { order: "asc" },
        include: {
          vocabulary: { include: { sentences: true } },
          character: true,
          grammarPoint: { include: { sentences: true } },
          listeningExercise: true,
        },
      },
    },
  });
  if (!lesson) return null;

  const items: StudyItem[] = [];
  for (const it of lesson.items) {
    if (it.vocabulary) {
      const v = it.vocabulary;
      items.push({
        itemType: "vocabulary",
        id: v.id,
        primary: v.simplified,
        pinyin: v.pinyin,
        meaning: v.definition,
        extra: {
          examples: v.sentences.map((s) => ({
            simplified: s.simplified,
            pinyin: s.pinyin,
            english: s.english,
          })),
        },
      });
    } else if (it.character) {
      const c = it.character;
      items.push({
        itemType: "character",
        id: c.id,
        primary: c.hanzi,
        pinyin: c.pinyin,
        meaning: c.meaning,
        extra: {
          strokeCount: c.strokeCount,
          components: parseStringList(c.components),
        },
      });
    } else if (it.grammarPoint) {
      const g = it.grammarPoint;
      items.push({
        itemType: "grammar",
        id: g.id,
        primary: g.title,
        meaning: g.summary,
        extra: {
          structure: g.structure,
          explanation: g.explanation,
          examples: g.sentences.map((s) => ({
            simplified: s.simplified,
            pinyin: s.pinyin,
            english: s.english,
          })),
        },
      });
    } else if (it.listeningExercise) {
      const l = it.listeningExercise;
      items.push({
        itemType: "listening",
        id: l.id,
        primary: l.promptSimplified,
        pinyin: l.promptPinyin,
        meaning: l.promptEnglish,
      });
    }
  }

  return {
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    summary: lesson.summary,
    kind: lesson.kind,
    foundation: lesson.contentJson
      ? (JSON.parse(lesson.contentJson) as SeedFoundationSection[])
      : null,
    items,
  };
}
