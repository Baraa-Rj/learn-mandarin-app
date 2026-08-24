import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getReviewQueue } from "@/services/review";
import { ReviewSession } from "@/components/review/ReviewSession";

export default async function ReviewPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/review");

  const queue = await getReviewQueue(session.user.id);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Review</h1>
        <div className="text-right text-sm text-[var(--muted)]">
          <p>{queue.totalDue} due</p>
          {queue.deferred > 0 && (
            <p className="text-[var(--warning)]">
              {queue.deferred} deferred to protect your load
            </p>
          )}
        </div>
      </div>

      {queue.items.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-lg font-semibold">Nothing due right now ✅</p>
          <p className="text-[var(--muted)] mt-1">
            Head to <Link className="text-[var(--accent)]" href="/learn">Learn</Link> to
            add new material to your deck.
          </p>
        </div>
      ) : (
        <ReviewSession initialItems={queue.items} />
      )}

      {queue.deferred > 0 && (
        <p className="mt-6 text-xs text-[var(--muted)] text-center">
          You have a large backlog. We&apos;re showing the most urgent cards first
          and holding back new material until you catch up (§64).
        </p>
      )}
    </div>
  );
}
