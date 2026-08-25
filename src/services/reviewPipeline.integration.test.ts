import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { prisma } from "@/db/prisma";
import {
  createUser,
  createVocab,
  createListening,
  createLessonWithVocab,
} from "@/test/factories";
import { gradeListening } from "@/services/listening";
import { recordSpeakingAttempt } from "@/services/speaking";
import { conversationFeedback } from "@/services/conversation";
import {
  recordMistake,
  recordMistakeWithReview,
  weakItems,
  weakTones,
} from "@/services/mistakes";
import { buildLessonPractice, gradeLessonExercise } from "@/services/practice";
import { ensureReviewCard, gradeCard } from "@/services/review";

// End-to-end (real SQLite) tests that the mistake→review pipeline is closed on
// every surface (§57) and that mistakes identify the specific learning item
// (§34). Each test uses a fresh user for isolation.

describe("review pipeline — every surface reaches the FSRS deck (§57)", () => {
  it("a wrong lesson/practice answer records the item and enters review", async () => {
    const user = await createUser();
    const { lesson } = await createLessonWithVocab({
      simplified: "苹果",
      pinyin: "píngguǒ",
      definition: "apple",
      tonePattern: "2,3",
      sentence: {
        simplified: "这个苹果很好吃。",
        pinyin: "Zhège píngguǒ hěn hǎochī.",
        english: "This apple is delicious.",
      },
    });
    const set = await buildLessonPractice(lesson.slug, "core");
    const fill = set!.exercises.find((e) => e.kind === "fill_blank");
    expect(fill).toBeTruthy();

    const res = await gradeLessonExercise(user.id, lesson.slug, fill!.id, "错", "core");
    expect(res.correct).toBe(false);

    const cards = await prisma.reviewCard.findMany({ where: { userId: user.id } });
    expect(cards.some((c) => c.itemType === "sentence")).toBe(true);
    const ms = await prisma.mistake.findMany({ where: { userId: user.id } });
    expect(ms.some((m) => m.itemType === "sentence")).toBe(true);
  });

  it("a listening mistake enters review (the completion screen's promise)", async () => {
    const user = await createUser();
    const ex = await createListening({ answer: "hello" });
    const res = await gradeListening(user.id, ex.id, "goodbye");
    expect(res.correct).toBe(false);

    const cards = await prisma.reviewCard.findMany({
      where: { userId: user.id, itemType: "listening", itemId: ex.id },
    });
    expect(cards).toHaveLength(1);
    expect(cards[0].dimension).toBe("listening");
    const ms = await prisma.mistake.findMany({
      where: { userId: user.id, itemType: "listening", itemId: ex.id },
    });
    expect(ms).toHaveLength(1);
  });

  it("a correct listening answer creates NO review card", async () => {
    const user = await createUser();
    const ex = await createListening({ answer: "hello" });
    await gradeListening(user.id, ex.id, "hello");
    const cards = await prisma.reviewCard.findMany({
      where: { userId: user.id, itemType: "listening" },
    });
    expect(cards).toHaveLength(0);
  });

  it("a speaking mistake enters review on the recall dimension", async () => {
    const user = await createUser();
    const v = await createVocab();
    const r = await recordSpeakingAttempt(user.id, {
      correct: false,
      phrase: v.simplified,
      itemType: "vocabulary",
      itemId: v.id,
    });
    expect(r.reviewed).toBe(true);
    const cards = await prisma.reviewCard.findMany({
      where: { userId: user.id, itemType: "vocabulary", itemId: v.id },
    });
    expect(cards).toHaveLength(1);
    expect(cards[0].dimension).toBe("recall");
  });

  it("a conversation correction maps to a content item and enters review", async () => {
    const user = await createUser();
    // Seed the word the correction's improved form contains (upsert: another test
    // may already have created 苹果 in the shared file-scoped test DB).
    await prisma.vocabulary.upsert({
      where: { simplified: "苹果" },
      create: { simplified: "苹果", pinyin: "píngguǒ", tonePattern: "2,3", definition: "apple" },
      update: {},
    });
    const scenario = await prisma.conversationScenario.create({
      data: {
        slug: `s-${randomUUID().slice(0, 8)}`,
        title: "Market",
        description: "",
        systemBrief: "",
        starterSimplified: "",
        starterPinyin: "",
        starterEnglish: "",
      },
    });
    // MockTutor flags V-O-了 → improved "我买了三个苹果" (contains 苹果).
    const fb = await conversationFeedback(user.id, scenario.slug, "beginner", [
      { role: "learner", content: "我买三个苹果了" },
    ]);
    expect(fb.corrections).toHaveLength(1);

    const cards = await prisma.reviewCard.findMany({
      where: { userId: user.id, itemType: "vocabulary" },
    });
    expect(cards).toHaveLength(1);
    const ms = await prisma.mistake.findMany({
      where: { userId: user.id, itemType: "vocabulary" },
    });
    expect(ms).toHaveLength(1);
  });

  it("the pipeline is idempotent — repeat mistakes don't duplicate cards", async () => {
    const user = await createUser();
    const v = await createVocab();
    await recordMistakeWithReview(user.id, {
      type: "vocabulary",
      itemType: "vocabulary",
      itemId: v.id,
    });
    await recordMistakeWithReview(user.id, {
      type: "vocabulary",
      itemType: "vocabulary",
      itemId: v.id,
    });
    const cards = await prisma.reviewCard.findMany({
      where: { userId: user.id, itemId: v.id },
    });
    expect(cards).toHaveLength(1);
  });
});

describe("mistakes identify the specific learning item (§34)", () => {
  it("keeps different words as distinct weaknesses (not one generic bucket)", async () => {
    const user = await createUser();
    const a = await createVocab();
    const b = await createVocab();
    await recordMistake(user.id, {
      type: "vocabulary",
      itemType: "vocabulary",
      itemId: a.id,
    });
    await recordMistake(user.id, {
      type: "vocabulary",
      itemType: "vocabulary",
      itemId: b.id,
    });
    // Repeat word A — should escalate in place, not create a third row.
    await recordMistake(user.id, {
      type: "vocabulary",
      itemType: "vocabulary",
      itemId: a.id,
    });

    const all = await prisma.mistake.findMany({ where: { userId: user.id } });
    expect(all).toHaveLength(2);
    expect(all.find((m) => m.itemId === a.id)?.frequency).toBe(2);
    expect(all.find((m) => m.itemId === b.id)?.frequency).toBe(1);
  });

  it("distinguishes a repeated tone-2 weakness from a vocabulary mistake", async () => {
    const user = await createUser();
    const w = await createVocab();
    await recordMistake(user.id, {
      type: "tone",
      itemType: "vocabulary",
      itemId: w.id,
      targetTone: 2,
    });
    await recordMistake(user.id, {
      type: "tone",
      itemType: "vocabulary",
      itemId: w.id,
      targetTone: 2,
    });
    await recordMistake(user.id, {
      type: "vocabulary",
      itemType: "vocabulary",
      itemId: w.id,
    });

    // Tone weakness is aggregated by target tone…
    expect(await weakTones(user.id)).toEqual([{ tone: 2, count: 2 }]);
    // …and coexists as a separate row from the generic vocabulary mistake.
    const weak = await weakItems(user.id, "vocabulary");
    expect(weak.some((m) => m.type === "tone")).toBe(true);
    expect(weak.some((m) => m.type === "vocabulary")).toBe(true);
  });
});

describe("FSRS scheduling is preserved (§2)", () => {
  it("advances a newly-created card's due date on a good rating", async () => {
    const user = await createUser();
    const v = await createVocab();
    await ensureReviewCard(user.id, "vocabulary", v.id, "recall");
    const card = await prisma.reviewCard.findFirstOrThrow({
      where: { userId: user.id, itemId: v.id },
    });
    const before = card.due.getTime();

    const { next } = await gradeCard(user.id, card.id, "good");
    expect(next.due.getTime()).toBeGreaterThan(before);

    const after = await prisma.reviewCard.findFirstOrThrow({
      where: { id: card.id },
    });
    expect(after.reps).toBe(1);
    const history = await prisma.reviewHistory.findMany({
      where: { cardId: card.id },
    });
    expect(history).toHaveLength(1);
  });
});
