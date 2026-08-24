import { prisma } from "@/db/prisma";
import { parseStringList } from "@/domain/content/json";
import { normalize } from "@/domain/exercises/grade";
import { recordMistake } from "./mistakes";
import { recordSkillAttempt } from "./skills";

export interface ListeningItemView {
  id: string;
  level: number;
  type: string;
  promptEnglish: string;
  // The Chinese text to be SPOKEN (revealed only after answering, so listening
  // is genuinely tested — not reading).
  audioText: string;
  promptSimplified: string;
  promptPinyin: string;
  choices: string[];
}

export async function getListeningSet(
  maxLevel = 3,
): Promise<ListeningItemView[]> {
  const rows = await prisma.listeningExercise.findMany({
    where: { level: { lte: maxLevel } },
    orderBy: [{ level: "asc" }, { slug: "asc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    level: r.level,
    type: r.type,
    promptEnglish: r.promptEnglish,
    audioText: r.audioText,
    promptSimplified: r.promptSimplified,
    promptPinyin: r.promptPinyin,
    choices: parseStringList(r.choices),
  }));
}

export interface ListeningGrade {
  correct: boolean;
  answer: string;
  simplified: string;
  pinyin: string;
}

/** Authoritative listening grade. Records a mistake + listening skill attempt. */
export async function gradeListening(
  userId: string,
  exerciseId: string,
  response: string,
): Promise<ListeningGrade> {
  const ex = await prisma.listeningExercise.findUnique({
    where: { id: exerciseId },
  });
  if (!ex) throw new Error("Listening exercise not found");

  const correct = normalize(response) === normalize(ex.answer);

  await recordSkillAttempt(userId, "listening", correct);
  if (!correct) {
    await recordMistake(userId, {
      type: "listening",
      pattern: ex.slug,
      itemType: "listening",
      itemId: ex.id,
      exampleWrong: response,
      exampleRight: ex.answer,
      source: "exercise",
    });
  }

  return {
    correct,
    answer: ex.answer,
    simplified: ex.promptSimplified,
    pinyin: ex.promptPinyin,
  };
}
