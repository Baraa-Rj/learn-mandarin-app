import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Dictionary } from "@/components/dictionary/Dictionary";

export default async function DictionaryPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dictionary");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-1">Dictionary & Search</h1>
      <p className="text-sm text-[var(--muted)] mb-6">
        Search across Chinese, pinyin, and English (§49). Open a word for full
        detail and add it straight to your review deck (§50).
      </p>
      <Dictionary />
    </div>
  );
}
