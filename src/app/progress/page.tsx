import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getProgress } from "@/services/progress";
import { getGamificationSummary } from "@/services/gamification";
import {
  AchievementsGrid,
  DailyGoals,
  LevelCard,
} from "@/components/gamification/ProgressPanels";

export default async function ProgressPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/progress");

  const [p, game] = await Promise.all([
    getProgress(session.user.id),
    getGamificationSummary(session.user.id),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">Progress</h1>

      {/* Level + XP + streak, then today's goals (§ motivation) */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <LevelCard s={game} />
        <DailyGoals goals={game.goals} />
      </div>

      {/* Fluency by ability, not a single score (§53) */}
      <div className="card mt-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-xs text-[var(--muted)]">Current stage</p>
            <p className="text-2xl font-bold">{p.stage}</p>
          </div>
          <span className="pill">Overall {p.overall}/100</span>
        </div>
        <p className="text-sm text-[var(--muted)] mt-2">{p.ability}</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="card text-center">
          <p className="text-3xl font-bold">{p.vocabularyKnown}</p>
          <p className="text-xs text-[var(--muted)]">words in review</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{p.charactersKnown}</p>
          <p className="text-xs text-[var(--muted)]">characters known</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold">{p.streak}</p>
          <p className="text-xs text-[var(--muted)]">day streak</p>
        </div>
      </div>

      <h2 className="mt-8 mb-3 font-semibold">Skills</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {p.skills.map((s) => (
          <div key={s.key} className="card">
            <div className="flex justify-between text-sm">
              <span>{s.label}</span>
              <span className="text-[var(--muted)]">{s.score}/100</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div className="h-full bg-[var(--primary)]" style={{ width: `${Math.max(2, s.score)}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <AchievementsGrid s={game} />
      </div>

      <div className="mt-8 flex items-center justify-between flex-wrap gap-2">
        <h2 className="font-semibold">Your data</h2>
        <a href="/api/export" className="btn" download>
          Export everything (JSON)
        </a>
      </div>
      <p className="text-sm text-[var(--muted)] mt-1">
        You own your data (§48) — download your profile, skills, review history,
        and mistakes as portable JSON any time.
      </p>

      <h2 className="mt-8 mb-3 font-semibold">Mistakes to work on (§34)</h2>
      {p.mistakes.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Nothing logged yet. Practice and conversation will surface areas to improve.</p>
      ) : (
        <ul className="space-y-2">
          {p.mistakes.map((m, i) => (
            <li key={i} className="card flex items-center justify-between">
              <div>
                <span className="hanzi">{m.pattern}</span>
                <span className="text-xs text-[var(--muted)] ml-2">({m.type})</span>
              </div>
              <span className="pill">{m.severity} · seen ×{m.frequency}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
