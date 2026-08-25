import Link from "next/link";
import type { WeaknessSummary, WeaknessItem } from "@/services/weakness";
import { TONE_INFO } from "@/domain/pinyin/tone";

// Severity → a simple status dot (actionable, not analytics).
const SEVERITY_DOT: Record<string, string> = {
  high: "🔴",
  medium: "🟠",
  low: "🟢",
};

function ItemRow({ item }: { item: WeaknessItem }) {
  return (
    <li className="flex items-center justify-between gap-2">
      <span>
        <span className="hanzi text-lg">{item.label}</span>
        {item.pinyin && (
          <span className="text-[var(--accent)] text-sm ml-2">{item.pinyin}</span>
        )}
      </span>
      <span
        className="text-sm"
        title={`${item.severity} · missed ×${item.frequency}`}
      >
        {SEVERITY_DOT[item.severity] ?? "🟢"}
      </span>
    </li>
  );
}

/**
 * Lightweight "your weak areas" panel (Phase 2): weak tones plus the top weak
 * vocabulary and characters, resolved to their labels. The point is actionable
 * information ("practise these"), not a dashboard. Links weak tones to the
 * dedicated tone drill.
 */
export function WeaknessPanel({ summary }: { summary: WeaknessSummary }) {
  const { tones, vocabulary, characters, totalUnresolved } = summary;
  if (totalUnresolved === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">
        Nothing logged yet. Practice, listening and conversation will surface the
        specific words, characters and tones to work on.
      </p>
    );
  }

  const maxTone = Math.max(1, ...tones.map((t) => t.count));

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {/* Tones */}
      <div className="card">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-sm">Tones</h3>
          {tones.length > 0 && (
            <Link href="/tones" className="text-xs text-[var(--accent)]">
              Practise →
            </Link>
          )}
        </div>
        {tones.length === 0 ? (
          <p className="text-xs text-[var(--muted)] mt-2">No tone misses yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {tones.map((t) => (
              <li key={t.tone} className="text-sm">
                <div className="flex justify-between">
                  <span>
                    {TONE_INFO[t.tone]?.label ?? t.tone}{" "}
                    <span aria-hidden>{TONE_INFO[t.tone]?.contour}</span>
                  </span>
                  <span className="text-[var(--muted)] text-xs">×{t.count}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--warning)]"
                    style={{ width: `${Math.round((t.count / maxTone) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Vocabulary */}
      <div className="card">
        <h3 className="font-medium text-sm">Vocabulary</h3>
        {vocabulary.length === 0 ? (
          <p className="text-xs text-[var(--muted)] mt-2">No weak words yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {vocabulary.map((v) => (
              <ItemRow key={v.itemId} item={v} />
            ))}
          </ul>
        )}
      </div>

      {/* Characters */}
      <div className="card">
        <h3 className="font-medium text-sm">Characters</h3>
        {characters.length === 0 ? (
          <p className="text-xs text-[var(--muted)] mt-2">No weak characters yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {characters.map((c) => (
              <ItemRow key={c.itemId} item={c} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
