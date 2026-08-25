import { prisma } from "@/db/prisma";
import { getCourseTree } from "@/domain/content/repository";

// The learner's progression path (§ "Where I am → completed → next → locked").
// Status is derived from REAL state: a lesson is "done" once its items have been
// introduced (an "introduce" XpEvent keyed by lessonId). The first not-done
// lesson in curriculum order is "current"; later ones are "locked" (a soft,
// friendly lock — still openable, so learning is never hard-gated).

export type LessonStatus = "done" | "current" | "locked";

export interface PathLesson {
  id: string;
  slug: string;
  title: string;
  summary: string;
  kind: string;
  items: number;
  status: LessonStatus;
}

export interface PathLevel {
  id: string;
  title: string;
  stage: number;
  lessons: PathLesson[];
  done: number;
  total: number;
}

export interface LearningPath {
  title: string;
  description: string;
  levels: PathLevel[];
  next: { slug: string; title: string } | null;
  completed: number;
  total: number;
}

export async function getLearningPath(userId: string): Promise<LearningPath | null> {
  const course = await getCourseTree();
  if (!course) return null;

  const introduced = await prisma.xpEvent.findMany({
    where: { userId, source: "introduce" },
    select: { refId: true },
  });
  const doneIds = new Set(introduced.map((e) => e.refId));

  // First not-done lesson in flat curriculum order becomes "current".
  let currentAssigned = false;
  let next: { slug: string; title: string } | null = null;
  let completed = 0;
  let total = 0;

  const levels: PathLevel[] = course.levels.map((level) => {
    let levelDone = 0;
    const lessons: PathLesson[] = level.lessons.map((lesson) => {
      total += 1;
      const isDone = doneIds.has(lesson.id);
      let status: LessonStatus;
      if (isDone) {
        status = "done";
        levelDone += 1;
        completed += 1;
      } else if (!currentAssigned) {
        status = "current";
        currentAssigned = true;
        next = { slug: lesson.slug, title: lesson.title };
      } else {
        status = "locked";
      }
      return {
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        summary: lesson.summary,
        kind: lesson.kind,
        items: lesson._count.items,
        status,
      };
    });
    return {
      id: level.id,
      title: level.title,
      stage: level.stage,
      lessons,
      done: levelDone,
      total: level.lessons.length,
    };
  });

  return {
    title: course.title,
    description: course.description,
    levels,
    next,
    completed,
    total,
  };
}
