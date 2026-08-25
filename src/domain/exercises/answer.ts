// Chinese-aware answer matching for free-response exercises (§9,§10). Separates
// *harmless* differences (punctuation, spacing, full/half-width, unicode form)
// and a small, documented set of linguistic variants from a genuinely different
// meaning. Pure + fully tested. No per-sentence exceptions: correctness stays
// meaningful — an unrelated sentence never matches.

// CN + EN punctuation and whitespace that should never affect correctness.
const PUNCT =
  /[\s，。！？、,.!?；;：:'"“”‘’()（）【】《》〈〉「」『』—–…·~～]/g;

/** Fold full-width ASCII (letters/digits/space) to half-width. */
function toHalfWidth(s: string): string {
  let out = "";
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0;
    if (code === 0x3000) out += " ";
    else if (code >= 0xff01 && code <= 0xff5e)
      out += String.fromCodePoint(code - 0xfee0);
    else out += ch;
  }
  return out;
}

/**
 * Canonical form for comparison: NFC, half-width, lower-case, punctuation and
 * whitespace stripped. Robust to formatting without loosening meaning.
 */
export function normalizeAnswer(text: string): string {
  return toHalfWidth(text.normalize("NFC"))
    .toLowerCase()
    .replace(PUNCT, "")
    .trim();
}

// Documented harmless linguistic variants. Swapping the polite second-person
// pronoun 您 ↔ 你 is acceptable in a translation exercise (both are "you"). The
// rule set is deliberately tiny and meaning-preserving — it is NOT a fuzzy match.
const VARIANT_RULES: { a: string; b: string }[] = [{ a: "您", b: "你" }];

/** Expand an answer into its equivalent variants under the documented rules. */
function expandVariants(normalized: string): Set<string> {
  const variants = new Set<string>([normalized]);
  for (const { a, b } of VARIANT_RULES) {
    for (const v of [...variants]) {
      if (v.includes(a)) variants.add(v.split(a).join(b));
      if (v.includes(b)) variants.add(v.split(b).join(a));
    }
  }
  return variants;
}

/**
 * The full set of accepted normalized forms for an answer plus any explicit
 * alternatives the content author supplied.
 */
export function acceptableAnswerSet(
  answer: string,
  extra: string[] = [],
): Set<string> {
  const out = new Set<string>();
  for (const base of [answer, ...extra]) {
    for (const v of expandVariants(normalizeAnswer(base))) out.add(v);
  }
  return out;
}

/**
 * True when `response` is an acceptable rendering of `answer` (or one of the
 * explicit `extra` alternatives): equal after normalization, up to documented
 * harmless variants. Empty responses never pass.
 */
export function matchesAnswer(
  response: string,
  answer: string,
  extra: string[] = [],
): boolean {
  const norm = normalizeAnswer(response);
  if (!norm) return false;
  return acceptableAnswerSet(answer, extra).has(norm);
}
