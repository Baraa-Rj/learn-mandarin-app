import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import { LEARNING_GOALS } from "@/domain/profile/types";

const GOAL_LABELS: Record<string, string> = {
  general: "General everyday Mandarin",
  supplier_trade: "Buying from Chinese suppliers / trade",
  business: "Professional & business Mandarin",
  travel: "Travel in China",
  media: "Understand Chinese media",
};

const SKILL_META = [
  ["listeningLevel", "Listening"],
  ["speakingLevel", "Speaking"],
  ["readingLevel", "Reading"],
  ["writingLevel", "Writing"],
  ["pronunciationLevel", "Pronunciation"],
  ["grammarMastery", "Grammar"],
] as const;

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/profile");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { profile: true, skills: true },
  });
  if (!user?.profile) redirect("/login");

  const p = user.profile;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold">{user.name || "Learner"}</h1>
          <p className="text-sm text-[var(--muted)]">{user.email}</p>
        </div>
        <span className="pill">Goal: {GOAL_LABELS[p.learningGoal] ?? p.learningGoal}</span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="card">
          <p className="text-xs text-[var(--muted)]">Overall level</p>
          <p className="text-3xl font-bold">{p.overallLevel}</p>
          <p className="text-xs text-[var(--muted)]">of 100</p>
        </div>
        <div className="card">
          <p className="text-xs text-[var(--muted)]">Vocabulary</p>
          <p className="text-3xl font-bold">{p.vocabularySize}</p>
          <p className="text-xs text-[var(--muted)]">words tracked</p>
        </div>
        <div className="card">
          <p className="text-xs text-[var(--muted)]">Characters</p>
          <p className="text-3xl font-bold">{p.charactersKnown}</p>
          <p className="text-xs text-[var(--muted)]">known</p>
        </div>
      </div>

      <h2 className="mt-8 mb-3 font-semibold">Skills</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {SKILL_META.map(([field, label]) => {
          const value = p[field];
          return (
            <div key={field} className="card">
              <div className="flex justify-between text-sm">
                <span>{label}</span>
                <span className="text-[var(--muted)]">{value}/100</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                <div
                  className="h-full bg-[var(--primary)]"
                  style={{ width: `${Math.min(100, Math.max(2, value))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-8 text-xs text-[var(--muted)]">
        Preferred session: {p.dailyMinutes} min/day · Pinyin: {p.pinyinMode} ·
        Streak: {p.studyStreak} day(s). These update as learning features ship
        (goal set from: {LEARNING_GOALS.join(", ")}).
      </p>
    </div>
  );
}
