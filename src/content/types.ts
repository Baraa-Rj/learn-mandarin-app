// Authoring types for seed content. These are plain data (no Prisma), loaded by
// prisma/seed.ts. Keeping content as typed data (not hard-coded in UI) satisfies
// §36/§37 and makes the curriculum replaceable.

export interface SeedCharacter {
  hanzi: string;
  pinyin: string;
  tone: number; // 0 = neutral
  meaning: string;
  radical: string;
  components: string[];
  strokeCount: number;
  hskLevel: number;
  frequencyRank: number;
  commonWords: string[];
}

export interface SeedSentence {
  simplified: string;
  pinyin: string;
  english: string;
  difficulty?: number;
}

export interface SeedVocabulary {
  simplified: string;
  traditional?: string;
  pinyin: string;
  tonePattern: string; // e.g. "3,3"
  definition: string;
  partOfSpeech: string;
  frequencyRank: number;
  hskLevel: number;
  tags?: string[];
  collocations?: string[];
  synonyms?: string[];
  antonyms?: string[];
  characterList?: string[];
  examples: SeedSentence[]; // at least one contextual example (§10)
}

export interface SeedGrammarPoint {
  slug: string;
  title: string;
  summary: string;
  explanation: string; // markdown
  structure: string;
  level: number;
  examples: SeedSentence[];
}

export interface SeedListening {
  slug: string;
  level: number; // 1..6
  type:
    | "choose_meaning"
    | "identify_word"
    | "type_what_you_heard"
    | "arrange"
    | "answer";
  promptSimplified: string;
  promptPinyin: string;
  promptEnglish: string;
  audioText: string;
  choices: string[];
  answer: string;
}

export interface SeedScenario {
  slug: string;
  title: string;
  track: "everyday" | "work" | "social" | "business";
  level: number;
  description: string;
  systemBrief: string;
  goals: string[];
  starterSimplified: string;
  starterPinyin: string;
  starterEnglish: string;
}

export interface SeedFoundationSection {
  heading: string;
  body: string; // markdown
  examples?: { text: string; pinyin: string; note?: string }[];
}
