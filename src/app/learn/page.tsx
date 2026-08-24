import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCourseTree } from "@/domain/content/repository";

const KIND_LABEL: Record<string, string> = {
  foundation: "Foundations",
  vocab: "Vocabulary",
  grammar: "Grammar",
  listening: "Listening",
  reading: "Reading",
  conversation: "Conversation",
};

export default async function LearnPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/learn");

  const course = await getCourseTree();
  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p>No curriculum loaded. Run <code>pnpm db:seed</code>.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">{course.title}</h1>
      <p className="text-[var(--muted)] mt-1">{course.description}</p>

      <div className="mt-8 space-y-8">
        {course.levels.map((level) => (
          <section key={level.id}>
            <div className="flex items-center gap-2 mb-3">
              <span className="pill">Stage {level.stage}</span>
              <h2 className="font-semibold">{level.title}</h2>
            </div>
            <ul className="space-y-2">
              {level.lessons.map((lesson) => (
                <li key={lesson.id}>
                  <Link
                    href={`/learn/${lesson.slug}`}
                    className="card flex items-center justify-between hover:border-[var(--accent)] transition-colors"
                  >
                    <div>
                      <p className="font-medium">{lesson.title}</p>
                      <p className="text-sm text-[var(--muted)]">{lesson.summary}</p>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <span className="pill">{KIND_LABEL[lesson.kind] ?? lesson.kind}</span>
                      <p className="text-xs text-[var(--muted)] mt-1">
                        {lesson._count.items} items
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
