import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import {
  buildLessonPractice,
  getPracticeDifficulty,
  toClientExercise,
} from "@/services/practice";
import { getLearningPath } from "@/services/path";
import type { PinyinMode } from "@/domain/profile/types";

export default async function PracticePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await auth();
  const { slug } = await params;
  if (!session?.user?.id) redirect(`/login?callbackUrl=/learn/${slug}/practice`);

  const difficulty = await getPracticeDifficulty(session.user.id);
  const [set, path, profile] = await Promise.all([
    buildLessonPractice(slug, difficulty),
    getLearningPath(session.user.id),
    prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { pinyinMode: true },
    }),
  ]);
  if (!set) notFound();
  const pinyinMode = (profile?.pinyinMode ?? "always") as PinyinMode;

  const clientExercises = set.exercises.map(toClientExercise);

  // The lesson that follows this one in curriculum order (for the completion CTA).
  const flat = path?.levels.flatMap((l) => l.lessons) ?? [];
  const here = flat.findIndex((l) => l.slug === slug);
  const nextLesson = here >= 0 ? flat[here + 1] : undefined;

  // Lazy import of the client runner to keep the page a server component.
  const { PracticeRunner } = await import(
    "@/components/practice/PracticeRunner"
  );

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Link href={`/learn/${slug}`} className="text-sm text-[var(--accent)]">
        ← Back to lesson
      </Link>
      <h1 className="text-2xl font-bold mt-2 mb-1">Practice: {set.title}</h1>
      <p className="text-sm text-[var(--muted)] mb-6">
        Active recall — get it wrong and it goes straight into your review deck.
      </p>
      <PracticeRunner
        slug={slug}
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
        exercises={clientExercises as any}
        difficulty={difficulty}
        pinyinMode={pinyinMode}
        nextHref={nextLesson ? `/learn/${nextLesson.slug}` : undefined}
        nextTitle={nextLesson?.title}
      />
    </div>
  );
}
