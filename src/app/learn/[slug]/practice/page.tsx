import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { buildLessonPractice, toClientExercise } from "@/services/practice";

export default async function PracticePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await auth();
  const { slug } = await params;
  if (!session?.user?.id) redirect(`/login?callbackUrl=/learn/${slug}/practice`);

  const set = await buildLessonPractice(slug);
  if (!set) notFound();

  const clientExercises = set.exercises.map(toClientExercise);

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
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <PracticeRunner slug={slug} exercises={clientExercises as any} />
    </div>
  );
}
