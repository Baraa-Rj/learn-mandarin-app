import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import { buildClientToneSet } from "@/services/tonePractice";
import { TONE_INFO } from "@/domain/pinyin/tone";
import type { PinyinMode } from "@/domain/profile/types";

export default async function TonesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/tones");

  const [set, profile] = await Promise.all([
    buildClientToneSet(session.user.id, 12),
    prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { pinyinMode: true },
    }),
  ]);
  const pinyinMode = (profile?.pinyinMode ?? "always") as PinyinMode;

  const { PracticeRunner } = await import(
    "@/components/practice/PracticeRunner"
  );

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">Tone practice</h1>
      <p className="text-sm text-[var(--muted)] mb-4">
        Hear it, then pick the tone. This targets the tones you miss most — it is
        tone <strong>recognition</strong>, not pronunciation scoring.
      </p>

      {set.weakTones.length > 0 && (
        <p className="text-sm mb-4">
          <span className="text-[var(--muted)]">Focusing on your weak tones: </span>
          {set.weakTones.map((t) => (
            <span key={t} className="pill mr-1">
              {TONE_INFO[t]?.label ?? t} {TONE_INFO[t]?.contour}
            </span>
          ))}
        </p>
      )}

      {set.exercises.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-lg font-semibold">No tone drills available yet.</p>
          <p className="text-[var(--muted)] mt-1">
            Study some vocabulary first, then come back.
          </p>
          <Link href="/learn" className="btn btn-primary mt-4 inline-block">
            Go to Learn
          </Link>
        </div>
      ) : (
        <PracticeRunner
          slug="tone-practice"
          /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
          exercises={set.exercises as any}
          pinyinMode={pinyinMode}
          gradeUrl="/api/tones/grade"
        />
      )}
    </div>
  );
}
