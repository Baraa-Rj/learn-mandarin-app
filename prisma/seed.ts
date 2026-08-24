/**
 * Database seed — loads the Stage 0–2 Mandarin curriculum (§62).
 * Idempotent: safe to re-run. Content is upserted by natural keys, then Course /
 * Level / Lesson / LessonItem structure is (re)built from the curriculum spec.
 */
import { PrismaClient } from "@prisma/client";
import { CHARACTERS } from "../src/content/seed/characters";
import { VOCABULARY } from "../src/content/seed/vocabulary";
import { GRAMMAR } from "../src/content/seed/grammar";
import { LISTENING } from "../src/content/seed/listening";
import { SCENARIOS } from "../src/content/seed/scenarios";
import { FOUNDATION_PINYIN } from "../src/content/seed/foundation";
import { COURSE, LEVELS } from "../src/content/seed/curriculum";

const prisma = new PrismaClient();

async function seedCharacters() {
  for (const c of CHARACTERS) {
    await prisma.character.upsert({
      where: { hanzi: c.hanzi },
      create: {
        hanzi: c.hanzi,
        pinyin: c.pinyin,
        tone: c.tone,
        meaning: c.meaning,
        radical: c.radical,
        components: JSON.stringify(c.components),
        strokeCount: c.strokeCount,
        hskLevel: c.hskLevel,
        frequencyRank: c.frequencyRank,
        commonWords: JSON.stringify(c.commonWords),
      },
      update: {
        pinyin: c.pinyin,
        tone: c.tone,
        meaning: c.meaning,
        radical: c.radical,
        components: JSON.stringify(c.components),
        strokeCount: c.strokeCount,
        hskLevel: c.hskLevel,
        frequencyRank: c.frequencyRank,
        commonWords: JSON.stringify(c.commonWords),
      },
    });
  }
}

async function seedVocabulary() {
  for (const v of VOCABULARY) {
    const vocab = await prisma.vocabulary.upsert({
      where: { simplified: v.simplified },
      create: {
        simplified: v.simplified,
        traditional: v.traditional ?? null,
        pinyin: v.pinyin,
        tonePattern: v.tonePattern,
        definition: v.definition,
        partOfSpeech: v.partOfSpeech,
        frequencyRank: v.frequencyRank,
        hskLevel: v.hskLevel,
        tags: JSON.stringify(v.tags ?? []),
        collocations: JSON.stringify(v.collocations ?? []),
        synonyms: JSON.stringify(v.synonyms ?? []),
        antonyms: JSON.stringify(v.antonyms ?? []),
        characterList: JSON.stringify(v.characterList ?? []),
      },
      update: {
        pinyin: v.pinyin,
        definition: v.definition,
        partOfSpeech: v.partOfSpeech,
        frequencyRank: v.frequencyRank,
        hskLevel: v.hskLevel,
        tonePattern: v.tonePattern,
        tags: JSON.stringify(v.tags ?? []),
        collocations: JSON.stringify(v.collocations ?? []),
        synonyms: JSON.stringify(v.synonyms ?? []),
        antonyms: JSON.stringify(v.antonyms ?? []),
        characterList: JSON.stringify(v.characterList ?? []),
      },
    });

    // Replace example sentences for this vocab (keeps re-seeding clean).
    await prisma.sentence.deleteMany({
      where: { vocabularyId: vocab.id, source: "seed" },
    });
    for (const s of v.examples) {
      await prisma.sentence.create({
        data: {
          simplified: s.simplified,
          pinyin: s.pinyin,
          english: s.english,
          difficulty: s.difficulty ?? v.hskLevel,
          vocabularyId: vocab.id,
          source: "seed",
        },
      });
    }
  }
}

async function seedGrammar() {
  for (const g of GRAMMAR) {
    const gp = await prisma.grammarPoint.upsert({
      where: { slug: g.slug },
      create: {
        slug: g.slug,
        title: g.title,
        summary: g.summary,
        explanation: g.explanation,
        structure: g.structure,
        level: g.level,
      },
      update: {
        title: g.title,
        summary: g.summary,
        explanation: g.explanation,
        structure: g.structure,
        level: g.level,
      },
    });
    await prisma.sentence.deleteMany({
      where: { grammarPointId: gp.id, source: "seed" },
    });
    for (const s of g.examples) {
      await prisma.sentence.create({
        data: {
          simplified: s.simplified,
          pinyin: s.pinyin,
          english: s.english,
          difficulty: s.difficulty ?? g.level,
          grammarPointId: gp.id,
          source: "seed",
        },
      });
    }
  }
}

async function seedListening() {
  for (const l of LISTENING) {
    await prisma.listeningExercise.upsert({
      where: { slug: l.slug },
      create: {
        slug: l.slug,
        level: l.level,
        type: l.type,
        promptSimplified: l.promptSimplified,
        promptPinyin: l.promptPinyin,
        promptEnglish: l.promptEnglish,
        audioText: l.audioText,
        choices: JSON.stringify(l.choices),
        answer: l.answer,
      },
      update: {
        level: l.level,
        type: l.type,
        promptSimplified: l.promptSimplified,
        promptPinyin: l.promptPinyin,
        promptEnglish: l.promptEnglish,
        audioText: l.audioText,
        choices: JSON.stringify(l.choices),
        answer: l.answer,
      },
    });
  }
}

async function seedScenarios() {
  for (const s of SCENARIOS) {
    await prisma.conversationScenario.upsert({
      where: { slug: s.slug },
      create: {
        slug: s.slug,
        title: s.title,
        track: s.track,
        level: s.level,
        description: s.description,
        systemBrief: s.systemBrief,
        goals: JSON.stringify(s.goals),
        starterSimplified: s.starterSimplified,
        starterPinyin: s.starterPinyin,
        starterEnglish: s.starterEnglish,
      },
      update: {
        title: s.title,
        track: s.track,
        level: s.level,
        description: s.description,
        systemBrief: s.systemBrief,
        goals: JSON.stringify(s.goals),
        starterSimplified: s.starterSimplified,
        starterPinyin: s.starterPinyin,
        starterEnglish: s.starterEnglish,
      },
    });
  }
}

async function seedCurriculum() {
  const course = await prisma.course.upsert({
    where: { slug: COURSE.slug },
    create: { slug: COURSE.slug, title: COURSE.title, description: COURSE.description },
    update: { title: COURSE.title, description: COURSE.description },
  });

  let levelOrder = 0;
  for (const lv of LEVELS) {
    const level = await prisma.level.upsert({
      where: { slug: lv.slug },
      create: {
        slug: lv.slug,
        title: lv.title,
        stage: lv.stage,
        order: levelOrder,
        courseId: course.id,
      },
      update: { title: lv.title, stage: lv.stage, order: levelOrder, courseId: course.id },
    });
    levelOrder += 1;

    let lessonOrder = 0;
    for (const ls of lv.lessons) {
      const contentJson =
        ls.foundation === "pinyin" ? JSON.stringify(FOUNDATION_PINYIN) : null;

      const lesson = await prisma.lesson.upsert({
        where: { slug: ls.slug },
        create: {
          slug: ls.slug,
          title: ls.title,
          summary: ls.summary,
          kind: ls.kind,
          order: lessonOrder,
          levelId: level.id,
          contentJson,
        },
        update: {
          title: ls.title,
          summary: ls.summary,
          kind: ls.kind,
          order: lessonOrder,
          levelId: level.id,
          contentJson,
        },
      });
      lessonOrder += 1;

      // Rebuild lesson items deterministically.
      await prisma.lessonItem.deleteMany({ where: { lessonId: lesson.id } });
      let itemOrder = 0;

      const addItem = async (
        itemType: string,
        ids: Partial<Record<
          | "vocabularyId"
          | "characterId"
          | "grammarPointId"
          | "listeningExerciseId",
          string
        >>,
      ) => {
        await prisma.lessonItem.create({
          data: { lessonId: lesson.id, order: itemOrder++, itemType, ...ids },
        });
      };

      for (const simplified of ls.vocab ?? []) {
        const v = await prisma.vocabulary.findUnique({ where: { simplified } });
        if (!v) throw new Error(`Lesson ${ls.slug}: missing vocab ${simplified}`);
        await addItem("vocabulary", { vocabularyId: v.id });
      }
      for (const hanzi of ls.characters ?? []) {
        const c = await prisma.character.findUnique({ where: { hanzi } });
        if (!c) throw new Error(`Lesson ${ls.slug}: missing character ${hanzi}`);
        await addItem("character", { characterId: c.id });
      }
      for (const slug of ls.grammar ?? []) {
        const g = await prisma.grammarPoint.findUnique({ where: { slug } });
        if (!g) throw new Error(`Lesson ${ls.slug}: missing grammar ${slug}`);
        await addItem("grammar", { grammarPointId: g.id });
      }
      for (const slug of ls.listening ?? []) {
        const l = await prisma.listeningExercise.findUnique({ where: { slug } });
        if (!l) throw new Error(`Lesson ${ls.slug}: missing listening ${slug}`);
        await addItem("listening", { listeningExerciseId: l.id });
      }
    }
  }
}

async function main() {
  console.log("[seed] characters…");
  await seedCharacters();
  console.log("[seed] vocabulary + examples…");
  await seedVocabulary();
  console.log("[seed] grammar…");
  await seedGrammar();
  console.log("[seed] listening…");
  await seedListening();
  console.log("[seed] scenarios…");
  await seedScenarios();
  console.log("[seed] curriculum (course/levels/lessons/items)…");
  await seedCurriculum();

  const counts = {
    characters: await prisma.character.count(),
    vocabulary: await prisma.vocabulary.count(),
    sentences: await prisma.sentence.count(),
    grammar: await prisma.grammarPoint.count(),
    listening: await prisma.listeningExercise.count(),
    scenarios: await prisma.conversationScenario.count(),
    lessons: await prisma.lesson.count(),
    lessonItems: await prisma.lessonItem.count(),
  };
  console.log("[seed] done:", counts);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
