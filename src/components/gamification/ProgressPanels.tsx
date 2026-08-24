import type { GamificationSummary } from "@/services/gamification";
import type { GoalProgress } from "@/domain/gamification/goals";

/** Level ring + XP-to-next bar + streak record. Motivating but compact. */
export function LevelCard({ s }: { s: GamificationSummary }) {
  const pct = Math.round(s.progress * 100);
  return (
    <div className="card">
      <div className="flex items-center gap-4">
        <div
          className="xp-badge-ring"
          style={{
            // Larger ring for the dashboard.
            width: "3.5rem",
            height: "3.5rem",
            fontSize: "1rem",
            ["--p" as string]: pct,
          }}
          aria-hidden
        >
          <span style={{ width: "2.7rem", height: "2.7rem", fontWeight: 800 }}>
            {s.level}
          </span>
        </div>
        <div className="flex-1">
          <p className="text-xs text-[var(--muted)]">Level {s.level}</p>
          <p className="text-xl font-bold leading-tight">{s.levelTitle}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold">{s.xp}</p>
          <p className="text-xs text-[var(--muted)]">total XP</p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
          <span>
            {s.xpIntoLevel} / {s.xpForLevel} XP
          </span>
          <span>{s.xpToNext} XP to level {s.level + 1}</span>
        </div>
        <div className="h-2.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.max(2, pct)}%`,
              background: "linear-gradient(90deg, var(--primary), var(--accent))",
            }}
          />
        </div>
      </div>

      <div className="mt-4 flex gap-6">
        <div>
          <p className="text-lg font-bold">🔥 {s.streak}</p>
          <p className="text-xs text-[var(--muted)]">day streak</p>
        </div>
        <div>
          <p className="text-lg font-bold">🏆 {s.longestStreak}</p>
          <p className="text-xs text-[var(--muted)]">longest streak</p>
        </div>
      </div>
    </div>
  );
}

export function DailyGoals({ goals }: { goals: GoalProgress[] }) {
  const allDone = goals.length > 0 && goals.every((g) => g.done);
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Today&apos;s goals</h3>
        {allDone && <span className="pill">All done ✓</span>}
      </div>
      <ul className="space-y-3">
        {goals.map((g) => (
          <li key={g.key}>
            <div className="flex justify-between text-sm mb-1">
              <span>
                {g.icon} {g.label}
              </span>
              <span className={g.done ? "text-[var(--success)] font-semibold" : "text-[var(--muted)]"}>
                {g.current} / {g.target}
                {g.done ? " ✓" : ""}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(2, Math.round(g.pct * 100))}%`,
                  background: g.done ? "var(--success)" : "var(--accent)",
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AchievementsGrid({ s }: { s: GamificationSummary }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">Achievements</h2>
        <span className="pill">
          {s.achievementsUnlocked} / {s.achievements.length}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {s.achievements.map((a) => (
          <div
            key={a.key}
            className={`card flex items-center gap-3 ${a.unlocked ? "" : "opacity-60"}`}
            title={a.unlocked ? "Unlocked" : "Locked"}
          >
            <span
              className="text-2xl"
              style={{ filter: a.unlocked ? "none" : "grayscale(1)" }}
            >
              {a.unlocked ? a.icon : "🔒"}
            </span>
            <div className="flex-1">
              <p className="font-medium text-sm">{a.name}</p>
              <p className="text-xs text-[var(--muted)]">{a.description}</p>
            </div>
            {a.xpReward > 0 && (
              <span className="pill shrink-0">+{a.xpReward} XP</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
