import { normalize } from "@/domain/exercises/grade";

// Speaking self-assessment via ASR transcript comparison (§6). This is NOT real
// phonetic/tone analysis — it compares what the recognizer *thought* it heard to
// the target text. Honest and clearly labeled as such in the UI.

/** Character-level Levenshtein distance. */
export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  let curr = new Array<number>(n + 1);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

export interface TranscriptComparison {
  exact: boolean;
  /** 0..1 similarity between transcript and target. */
  similarity: number;
  /** Target characters the recognizer did not pick up. */
  missing: string[];
  rating: "great" | "close" | "keep_practicing" | "none";
}

export function compareTranscript(
  target: string,
  transcript: string,
): TranscriptComparison {
  const t = normalize(target);
  const r = normalize(transcript);

  if (!r) {
    return { exact: false, similarity: 0, missing: [...t], rating: "none" };
  }

  const dist = levenshtein(t, r);
  const similarity = t.length === 0 ? 0 : 1 - dist / Math.max(t.length, r.length);

  const recogSet = new Set([...r]);
  const missing = [...new Set([...t])].filter((ch) => !recogSet.has(ch));

  let rating: TranscriptComparison["rating"];
  if (t === r) rating = "great";
  else if (similarity >= 0.6) rating = "close";
  else rating = "keep_practicing";

  return { exact: t === r, similarity, missing, rating };
}
