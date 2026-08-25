import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import {
  SpeakingPractice,
  type SpeakTarget,
} from "@/components/speaking/SpeakingPractice";

export default async function SpeakPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/speak");

  // A mix of high-frequency words and short sentences to say aloud.
  const vocab = await prisma.vocabulary.findMany({
    orderBy: { frequencyRank: "asc" },
    take: 6,
    include: { sentences: { take: 1 } },
  });

  const targets: SpeakTarget[] = [];
  for (const v of vocab) {
    targets.push({
      hanzi: v.simplified,
      pinyin: v.pinyin,
      english: v.definition,
      itemType: "vocabulary",
      itemId: v.id,
    });
    const s = v.sentences[0];
    if (s)
      targets.push({
        hanzi: s.simplified,
        pinyin: s.pinyin,
        english: s.english,
        itemType: "sentence",
        itemId: s.id,
      });
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">Speak</h1>
      <p className="text-sm text-[var(--muted)] mb-6">
        Hear it, then say it. Record yourself and compare to the native audio.
        Automated pronunciation checking (where your browser supports it) is a
        rough guide — not a substitute for a native speaker (§6).
      </p>
      <SpeakingPractice targets={targets} />
    </div>
  );
}
