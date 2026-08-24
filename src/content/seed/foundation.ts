import type { SeedFoundationSection } from "../types";

// Stage 0 Foundations explainer content (§4,§5). Stored as structured JSON on a
// foundation Lesson. Explains WHY Mandarin pronunciation works as it does.
export const FOUNDATION_PINYIN: SeedFoundationSection[] = [
  {
    heading: "What is Pinyin?",
    body: "Pinyin is the official system for writing the sounds of Mandarin with the Latin alphabet. Every syllable = an **initial** (starting consonant, sometimes none) + a **final** (the rest) + a **tone**. Pinyin is scaffolding: you'll lean on it early, then gradually read characters directly.",
  },
  {
    heading: "The four tones (+ neutral)",
    body: "Mandarin is tonal: the same syllable with a different pitch contour is a different word. The classic example is **ma**:",
    examples: [
      { text: "mā 妈", pinyin: "mā", note: "1st: high & flat — 'mother'" },
      { text: "má 麻", pinyin: "má", note: "2nd: rising — 'hemp'" },
      { text: "mǎ 马", pinyin: "mǎ", note: "3rd: dip then rise — 'horse'" },
      { text: "mà 骂", pinyin: "mà", note: "4th: sharp falling — 'to scold'" },
      { text: "ma 吗", pinyin: "ma", note: "neutral: light & quick — question particle" },
    ],
  },
  {
    heading: "Initials",
    body: "Initials are the opening consonants. Tricky groups for beginners: **j q x** (tongue near the hard palate) vs **zh ch sh r** (tongue curled back) vs **z c s** (flat). Aspiration matters: **p t k q c ch** are puffs of air; **b d g j z zh** are not.",
    examples: [
      { text: "b p m f", pinyin: "b p m f", note: "lips" },
      { text: "d t n l", pinyin: "d t n l", note: "tongue tip" },
      { text: "g k h", pinyin: "g k h", note: "back of mouth" },
      { text: "j q x", pinyin: "j q x", note: "palatal" },
      { text: "zh ch sh r", pinyin: "zh ch sh r", note: "retroflex" },
      { text: "z c s", pinyin: "z c s", note: "flat sibilants" },
    ],
  },
  {
    heading: "Finals",
    body: "Finals are vowels and vowel+nasal endings. Note **ü** (as in 女 nǚ): round your lips as for 'oo' but say 'ee'. After j/q/x/y it's written as plain u.",
    examples: [
      { text: "a o e i u ü", pinyin: "a o e i u ü", note: "simple finals" },
      { text: "ai ei ao ou", pinyin: "ai ei ao ou", note: "diphthongs" },
      { text: "an en ang eng ong", pinyin: "an en ang eng ong", note: "nasal finals" },
    ],
  },
  {
    heading: "Tone changes (sandhi) you must know",
    body: "Rules that override the written tone:\n\n- **Third-tone sandhi:** a 3rd tone before another 3rd tone becomes 2nd. 你好 is written nǐ hǎo but said *ní hǎo*.\n- **不 (bù):** normally 4th tone, but becomes 2nd (bú) before another 4th tone — 不是 → *bú shì*.\n- **一 (yī):** 1st tone alone, becomes 4th (yì) before 1st/2nd/3rd tones, and 2nd (yí) before a 4th tone — 一个 → *yí gè*.",
  },
  {
    heading: "Basic sentence structure",
    body: "Mandarin core order is **Subject–Verb–Object**, like English: 我 (I) 喝 (drink) 水 (water). Time and place usually come **before** the verb, not after: 我**今天**去学校 (I go to school **today**). There are no verb conjugations or plurals to memorize — context and particles do that work.",
  },
];
