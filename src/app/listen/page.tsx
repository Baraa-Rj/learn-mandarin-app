import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getListeningSet } from "@/services/listening";
import { ListeningRunner } from "@/components/listening/ListeningRunner";

export default async function ListenPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/listen");

  const items = await getListeningSet(3);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">Listen</h1>
      <p className="text-sm text-[var(--muted)] mb-6">
        Audio-first comprehension (§15). Play the sound, then answer — the text is
        hidden until you respond, so you&apos;re really listening, not reading.
      </p>
      {items.length === 0 ? (
        <p>No listening content. Run <code>pnpm db:seed</code>.</p>
      ) : (
        <ListeningRunner items={items} />
      )}
    </div>
  );
}
