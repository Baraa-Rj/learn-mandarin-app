"use client";

import { useState } from "react";
import { SpeakButton } from "@/components/audio/SpeakButton";

interface SearchResult {
  kind: "vocabulary" | "character" | "grammar";
  key: string;
  title: string;
  subtitle: string;
}
interface VocabDetail {
  simplified: string;
  pinyin: string;
  definition: string;
  partOfSpeech: string;
  hskLevel: number;
  tags: string[];
  collocations: string[];
  characterList: string[];
  examples: { simplified: string; pinyin: string; english: string }[];
}

export function Dictionary() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [detail, setDetail] = useState<VocabDetail | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setDetail(null);
    const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
    const data = await res.json();
    setResults(data.results ?? []);
    setSearched(true);
  }

  async function openVocab(word: string) {
    const res = await fetch(`/api/dictionary?word=${encodeURIComponent(word)}`);
    if (!res.ok) return;
    const data = await res.json();
    setDetail(data.detail);
    setAdded(null);
  }

  async function addToReview(word: string, vocabId?: string) {
    // Look up id lazily via the detail (we only have simplified here); the
    // dictionary endpoint returned the vocab, so add by re-fetching id.
    const res = await fetch(`/api/dictionary?word=${encodeURIComponent(word)}`);
    const data = await res.json();
    const id = vocabId ?? (data.detail as { id?: string })?.id;
    if (!id) return;
    const add = await fetch("/api/review/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemType: "vocabulary", itemId: id }),
    });
    const r = await add.json();
    setAdded(r.created ? "Added to your review deck ✓" : "Already in your reviews");
  }

  return (
    <div className="space-y-5">
      <form onSubmit={search} className="flex gap-2">
        <input
          className="input"
          placeholder="Search 中文, pinyin, or English…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn btn-primary">Search</button>
      </form>

      {detail ? (
        <div className="card space-y-3">
          <button className="text-sm text-[var(--accent)]" onClick={() => setDetail(null)}>
            ← Results
          </button>
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="hanzi text-3xl font-bold">{detail.simplified}</span>
            <span className="text-[var(--accent)] text-lg">{detail.pinyin}</span>
            <SpeakButton text={detail.simplified} />
          </div>
          <p>{detail.definition}</p>
          <p className="text-xs text-[var(--muted)]">
            {detail.partOfSpeech} · HSK {detail.hskLevel}
            {detail.tags.length > 0 && ` · ${detail.tags.join(", ")}`}
          </p>
          {detail.collocations.length > 0 && (
            <p className="text-sm">
              <span className="text-[var(--muted)]">Common: </span>
              <span className="hanzi">{detail.collocations.join("、")}</span>
            </p>
          )}
          {detail.examples.length > 0 && (
            <div>
              <p className="text-sm font-medium">Examples</p>
              <ul className="mt-1 space-y-1">
                {detail.examples.map((ex, i) => (
                  <li key={i} className="text-sm">
                    <span className="hanzi">{ex.simplified}</span>{" "}
                    <span className="text-[var(--accent)]">{ex.pinyin}</span>{" "}
                    <span className="text-[var(--muted)]">— {ex.english}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex items-center gap-3">
            <button className="btn btn-primary" onClick={() => addToReview(detail.simplified)}>
              Add to Review
            </button>
            {added && <span className="text-sm text-[var(--success)]">{added}</span>}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {searched && results.length === 0 && (
            <p className="text-sm text-[var(--muted)]">No matches. Try another spelling.</p>
          )}
          {results.map((r) => (
            <button
              key={`${r.kind}-${r.key}`}
              className="card w-full text-left hover:border-[var(--accent)]"
              onClick={() => r.kind === "vocabulary" && openVocab(r.key)}
              disabled={r.kind !== "vocabulary"}
            >
              <div className="flex justify-between items-center">
                <span className="hanzi">{r.title}</span>
                <span className="pill">{r.kind}</span>
              </div>
              <p className="text-sm text-[var(--muted)]">{r.subtitle}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
