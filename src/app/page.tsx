import Link from "next/link";
import { auth } from "@/auth";
import { assembleDashboard } from "@/services/dashboard";
import { TodayPlan } from "@/components/dashboard/TodayPlan";

const PILLARS = [
  ["Pinyin & Tones", "Hear and produce mā má mǎ mà — the foundation."],
  ["Characters", "Learn 汉字 through words and sentences, not isolation."],
  ["Vocabulary (SRS)", "FSRS spaced repetition across recognition, recall & production."],
  ["Listening", "From slow words to native-speed, unscripted speech."],
  ["Speaking", "Record, shadow, and practice real pronunciation."],
  ["Conversation", "An AI tutor for everyday and business Mandarin."],
];

export default async function HomePage() {
  const session = await auth();

  // Logged-in learners get the "Today's Mandarin" dashboard (§69).
  if (session?.user?.id) {
    const dashboard = await assembleDashboard(session.user.id);
    return <TodayPlan data={dashboard} />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="text-center max-w-2xl mx-auto">
        <span className="pill">Beginner → Professional Mandarin</span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight">
          Your personal Mandarin training system
        </h1>
        <p className="mt-4 text-[var(--muted)] text-lg">
          Not a flashcard app. A long-term system that builds listening,
          speaking, reading, writing, and real conversation — with spaced
          repetition and an AI tutor that adapts to you.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          {session ? (
            <Link href="/profile" className="btn btn-primary">
              Go to my profile
            </Link>
          ) : (
            <>
              <Link href="/signup" className="btn btn-primary">
                Start from zero
              </Link>
              <Link href="/login" className="btn">
                I have an account
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PILLARS.map(([title, body]) => (
          <div key={title} className="card">
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
          </div>
        ))}
      </section>

      <p className="mt-10 text-center text-xs text-[var(--muted)]">
        Phase 1 MVP in active development. Sections light up in the nav as they
        ship.
      </p>
    </div>
  );
}
