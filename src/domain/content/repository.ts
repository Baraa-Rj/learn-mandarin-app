import { prisma } from "@/db/prisma";
import { parseStringList } from "./json";

// Parsed view models — JSON String columns decoded into real arrays so callers
// never touch the storage encoding.

export interface VocabularyDetail {
  id: string;
  simplified: string;
  traditional: string | null;
  pinyin: string;
  tonePattern: string;
  definition: string;
  partOfSpeech: string;
  frequencyRank: number;
  hskLevel: number;
  tags: string[];
  collocations: string[];
  synonyms: string[];
  antonyms: string[];
  characterList: string[];
  examples: { simplified: string; pinyin: string; english: string }[];
}

export async function getVocabularyDetail(
  simplified: string,
): Promise<VocabularyDetail | null> {
  const v = await prisma.vocabulary.findUnique({
    where: { simplified },
    include: { sentences: { orderBy: { id: "asc" } } },
  });
  if (!v) return null;
  return {
    id: v.id,
    simplified: v.simplified,
    traditional: v.traditional,
    pinyin: v.pinyin,
    tonePattern: v.tonePattern,
    definition: v.definition,
    partOfSpeech: v.partOfSpeech,
    frequencyRank: v.frequencyRank,
    hskLevel: v.hskLevel,
    tags: parseStringList(v.tags),
    collocations: parseStringList(v.collocations),
    synonyms: parseStringList(v.synonyms),
    antonyms: parseStringList(v.antonyms),
    characterList: parseStringList(v.characterList),
    examples: v.sentences.map((s) => ({
      simplified: s.simplified,
      pinyin: s.pinyin,
      english: s.english,
    })),
  };
}

export interface SearchResult {
  kind: "vocabulary" | "character" | "grammar";
  key: string; // simplified / hanzi / slug
  title: string;
  subtitle: string;
}

/**
 * Global search across Chinese, pinyin, and English (§49). Case-insensitive.
 */
export async function searchContent(query: string): Promise<SearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  const [vocab, chars, grammar] = await Promise.all([
    prisma.vocabulary.findMany({
      where: {
        OR: [
          { simplified: { contains: q } },
          { pinyin: { contains: q } },
          { definition: { contains: q } },
        ],
      },
      take: 25,
      orderBy: { frequencyRank: "asc" },
    }),
    prisma.character.findMany({
      where: {
        OR: [
          { hanzi: { contains: q } },
          { pinyin: { contains: q } },
          { meaning: { contains: q } },
        ],
      },
      take: 25,
      orderBy: { frequencyRank: "asc" },
    }),
    prisma.grammarPoint.findMany({
      where: { OR: [{ title: { contains: q } }, { summary: { contains: q } }] },
      take: 10,
    }),
  ]);

  return [
    ...vocab.map((v): SearchResult => ({
      kind: "vocabulary",
      key: v.simplified,
      title: `${v.simplified} · ${v.pinyin}`,
      subtitle: v.definition,
    })),
    ...chars.map((c): SearchResult => ({
      kind: "character",
      key: c.hanzi,
      title: `${c.hanzi} · ${c.pinyin}`,
      subtitle: c.meaning,
    })),
    ...grammar.map((g): SearchResult => ({
      kind: "grammar",
      key: g.slug,
      title: g.title,
      subtitle: g.summary,
    })),
  ];
}

/** Course → levels → lessons tree for the Learn overview (§4). */
export async function getCourseTree() {
  return prisma.course.findFirst({
    orderBy: { order: "asc" },
    include: {
      levels: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            orderBy: { order: "asc" },
            include: { _count: { select: { items: true } } },
          },
        },
      },
    },
  });
}
