import Link from "next/link";
import type { Dashboard } from "@/services/dashboard";
import { LevelCard, DailyGoals } from "@/components/gamification/ProgressPanels";

export function TodayPlan({ data }: { data: Dashboard }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="text-sm text-[var(--muted)]">Welcome back, {data.name}</p>
          <h1 className="text-3xl font-bold">Today&apos;s Mandarin</h1>
        </div>
        <div className="flex gap-4 text-center">
          <div>
            <p className="text-2xl font-bold">{data.reviewsDue}</p>
            <p className="text-xs text-[var(--muted)]">reviews due</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{data.overall}</p>
            <p className="text-xs text-[var(--muted)]">{data.stage}</p>
          </div>
        </div>
      </div>

      {/* Continue learning — the single most important next action (§9). */}
      {data.continueLesson && (
        <Link
          href={`/learn/${data.continueLesson.slug}`}
          className="card card-interactive mt-6 flex items-center justify-between enter-up"
        >
          <div>
            <p className="text-xs text-[var(--accent)] font-semibold">
              ▶ Continue learning
            </p>
            <p className="text-lg font-bold">{data.continueLesson.title}</p>
            <p className="text-sm text-[var(--muted)]">
              Lesson {data.lessonsCompleted + 1} of {data.lessonsTotal}
            </p>
          </div>
          <span className="btn btn-primary shrink-0">Go →</span>
        </Link>
      )}

      {data.reviewsDue > 0 && (
        <Link
          href="/review"
          className="card card-interactive mt-4 flex items-center justify-between enter-up"
        >
          <div>
            <p className="text-xs text-[var(--warning)] font-semibold">
              🔄 Ready for review
            </p>
            <p className="text-lg font-bold">
              {data.reviewsDue} item{data.reviewsDue === 1 ? "" : "s"} due
            </p>
            <p className="text-sm text-[var(--muted)]">
              Spaced repetition keeps what you learned from fading.
            </p>
          </div>
          <span className="btn shrink-0">Review →</span>
        </Link>
      )}

      {/* Level + daily goals: motivation up top, learning right below (§ hierarchy) */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <LevelCard s={data.game} />
        <DailyGoals goals={data.game.goals} />
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">
            Your plan ({data.plan.totalMinutes} min)
          </h2>
          <Link href="/settings" className="text-xs text-[var(--accent)]">
            Change session length
          </Link>
        </div>
        {data.plan.blocks.length === 0 ? (
          <div className="card">
            <p>All caught up! Head to <Link className="text-[var(--accent)]" href="/learn">Learn</Link> to add new material.</p>
          </div>
        ) : (
          <ol className="space-y-2">
            {data.plan.blocks.map((b) => (
              <li key={b.key}>
                <Link
                  href={b.href}
                  className="card flex items-center justify-between hover:border-[var(--accent)]"
                >
                  <div>
                    <p className="font-medium">{b.label}</p>
                    <p className="text-sm text-[var(--muted)]">{b.reason}</p>
                  </div>
                  <span className="pill shrink-0 ml-3">{b.minutes} min</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <section className="card">
          <h3 className="font-semibold mb-2">Weakest areas (§34)</h3>
          <ul className="space-y-2">
            {data.weakest.map((w) => (
              <li key={w.key}>
                <div className="flex justify-between text-sm">
                  <span>{w.label}</span>
                  <span className="text-[var(--muted)]">{w.score}%</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                  <div className="h-full bg-[var(--warning)]" style={{ width: `${Math.max(3, w.score)}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <Link href="/progress" className="text-xs text-[var(--accent)] mt-3 inline-block">
            Full progress →
          </Link>
        </section>

        <section className="card">
          <h3 className="font-semibold mb-2">Recent mistakes</h3>
          {data.mistakes.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No mistakes logged yet — they&apos;ll appear as you practice.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {data.mistakes.map((m, i) => (
                <li key={i} className="flex justify-between">
                  <span className="hanzi">{m.pattern}</span>
                  <span className="pill">{m.severity} · ×{m.frequency}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
