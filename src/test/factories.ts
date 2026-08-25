import { randomUUID } from "node:crypto";
import { prisma } from "@/db/prisma";

// Minimal content/user factories for integration tests. Each returns a real row
// in the test DB; callers scope everything to a fresh user for isolation.

export async function createUser() {
  const user = await prisma.user.create({
    data: { email: `test-${randomUUID()}@example.com` },
  });
  await prisma.profile.create({ data: { userId: user.id } });
  return user;
}

export async function createVocab(
  overrides: Partial<{
    simplified: string;
    pinyin: string;
    tonePattern: string;
    definition: string;
  }> = {},
) {
  return prisma.vocabulary.create({
    data: {
      simplified: overrides.simplified ?? `词${randomUUID().slice(0, 8)}`,
      pinyin: overrides.pinyin ?? "cí",
      tonePattern: overrides.tonePattern ?? "2",
      definition: overrides.definition ?? "test word",
    },
  });
}

export async function createListening(
  overrides: Partial<{ answer: string; audioText: string }> = {},
) {
  return prisma.listeningExercise.create({
    data: {
      slug: `lst-${randomUUID().slice(0, 8)}`,
      promptSimplified: "你好",
      promptPinyin: "nǐ hǎo",
      promptEnglish: "a greeting",
      audioText: overrides.audioText ?? "你好",
      choices: JSON.stringify(["hello", "goodbye", "thanks"]),
      answer: overrides.answer ?? "hello",
    },
  });
}

/** A Course→Level→Lesson→LessonItem(vocabulary) chain with one example sentence. */
export async function createLessonWithVocab(opts: {
  simplified: string;
  pinyin: string;
  definition: string;
  tonePattern?: string;
  sentence: { simplified: string; pinyin: string; english: string };
}) {
  const suffix = randomUUID().slice(0, 8);
  const course = await prisma.course.create({
    data: { slug: `c-${suffix}`, title: "T", description: "" },
  });
  const level = await prisma.level.create({
    data: { courseId: course.id, slug: `l-${suffix}`, title: "L" },
  });
  const lesson = await prisma.lesson.create({
    data: { levelId: level.id, slug: `les-${suffix}`, title: "Lesson" },
  });
  const vocab = await prisma.vocabulary.create({
    data: {
      simplified: opts.simplified,
      pinyin: opts.pinyin,
      tonePattern: opts.tonePattern ?? "",
      definition: opts.definition,
    },
  });
  const sentence = await prisma.sentence.create({
    data: {
      simplified: opts.sentence.simplified,
      pinyin: opts.sentence.pinyin,
      english: opts.sentence.english,
      vocabularyId: vocab.id,
    },
  });
  await prisma.lessonItem.create({
    data: {
      lessonId: lesson.id,
      order: 0,
      itemType: "vocabulary",
      vocabularyId: vocab.id,
    },
  });
  return { lesson, vocab, sentence };
}
