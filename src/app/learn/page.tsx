import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getLearningPath, type LessonStatus } from "@/services/path";

const KIND_LABEL: Record<string, string> = {
  foundation: "Foundations",
  vocab: "Vocabulary",
  grammar: "Grammar",
  listening: "Listening",
  reading: "Reading",
  conversation: "Conversation",
};

const NODE_MARK: Record<LessonStatus, string> = {
  done: "✓",
  current: "▶",
  locked: "🔒",
};

export default async function LearnPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/learn");

  const path = await getLearningPath(session.user.id);
  if (!path) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p>
          No curriculum loaded. Run <code>pnpm db:seed</code>.
        </p>
      </div>
    );
  }

  const pct = path.total > 0 ? Math.round((path.completed / path.total) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">{path.title}</h1>
      <p className="text-[var(--muted)] mt-1">{path.description}</p>

      {/* Overall path progress */}
      <div className="card mt-4 enter-up">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="font-semibold">Your progress</span>
          <span className="text-[var(--muted)]">
            {path.completed} / {path.total} lessons · {pct}%
          </span>
        </div>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
        {path.next && (
          <Link
            href={`/learn/${path.next.slug}`}
            className="btn btn-primary mt-4 w-full"
          >
            {path.completed === 0 ? "Start learning" : "Continue"}: {path.next.title} →
          </Link>
        )}
      </div>

      <div className="mt-8 space-y-8">
        {path.levels.map((level) => (
          <section key={level.id}>
            <div className="flex items-center gap-2 mb-3">
              <span className="pill">Stage {level.stage}</span>
              <h2 className="font-semibold">{level.title}</h2>
              <span className="text-xs text-[var(--muted)] ml-auto">
                {level.done}/{level.total}
              </span>
            </div>

            <ul className="path-list">
              {level.lessons.map((lesson) => (
                <li key={lesson.id} className={`path-item ${lesson.status}`}>
                  <span className={`path-node ${lesson.status}`}>
                    {NODE_MARK[lesson.status]}
                  </span>
                  <Link
                    href={`/learn/${lesson.slug}`}
                    className={`path-card ${lesson.status}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          {lesson.title}
                          {lesson.status === "done" && (
                            <span className="text-[var(--success)] text-sm ml-2">
                              Completed
                            </span>
                          )}
                          {lesson.status === "current" && (
                            <span className="text-[var(--primary)] text-sm ml-2">
                              Up next
                            </span>
                          )}
                        </p>
                        <p className="text-sm text-[var(--muted)]">{lesson.summary}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="pill">
                          {KIND_LABEL[lesson.kind] ?? lesson.kind}
                        </span>
                        <p className="text-xs text-[var(--muted)] mt-1">
                          {lesson.items} items
                        </p>
                      </div>
                    </div>
                    {lesson.status === "locked" && (
                      <p className="text-xs text-[var(--muted)] mt-2">
                        🔒 Suggested later — finish earlier lessons first, or open
                        it anyway.
                      </p>
                    )}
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
