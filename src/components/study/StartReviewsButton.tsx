"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function StartReviewsButton({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onClick() {
    setLoading(true);
    setMsg(null);
    const res = await fetch("/api/learn/introduce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setMsg("Could not add these items. Are you logged in?");
      return;
    }
    setMsg(
      data.created > 0
        ? `Added ${data.created} review card(s). Redirecting…`
        : "These items are already in your reviews. Redirecting…",
    );
    setTimeout(() => {
      router.push("/review");
      router.refresh();
    }, 700);
  }

  return (
    <div className="flex items-center gap-3">
      <button className="btn btn-primary" onClick={onClick} disabled={loading}>
        {loading ? "Adding…" : "Add to my reviews →"}
      </button>
      {msg && <span className="text-sm text-[var(--muted)]">{msg}</span>}
    </div>
  );
}
