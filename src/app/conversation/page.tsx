import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listScenarios } from "@/services/conversation";
import { getTutor } from "@/ai";
import { ConversationRunner } from "@/components/conversation/ConversationRunner";

export default async function ConversationPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/conversation");

  const scenarios = await listScenarios();
  const isLive = getTutor().isLive;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">Conversation</h1>
      <p className="text-sm text-[var(--muted)] mb-6">
        Practice real scenarios with an AI partner. Talk freely — you&apos;ll get
        corrections afterward, not mid-sentence (§20), and your mistakes flow into
        your review deck.
      </p>
      <ConversationRunner scenarios={scenarios} isLive={isLive} />
    </div>
  );
}
