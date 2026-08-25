import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { buildHanziSession } from "@/services/hanzi";
import { HanziRunner } from "@/components/hanzi/HanziRunner";

export default async function HanziPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/hanzi");

  const set = await buildHanziSession(session.user.id);

  if (set.steps.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="text-2xl font-bold">Hanzi</h1>
        <p className="text-[var(--muted)] mt-2">
          No characters are loaded yet. Run <code>pnpm db:seed</code> to load the
          curriculum.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold">Learn characters</h1>
        <span className="pill">{set.characters} characters</span>
      </div>
      <p className="text-sm text-[var(--muted)] mb-6">
        Learn each 汉字 by its parts, then prove it: recognize the meaning, recall
        the character, and rebuild it from its components. Everything you touch
        enters your spaced-repetition deck.
      </p>
      <HanziRunner steps={set.steps} />
    </div>
  );
}
