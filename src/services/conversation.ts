import { prisma } from "@/db/prisma";
import { parseStringList } from "@/domain/content/json";
import { getTutor } from "@/ai";
import type {
  ChatTurn,
  ConversationFeedback,
  Difficulty,
  TutorReply,
} from "@/ai";
import { recordMistake } from "./mistakes";
import { recordSkillAttempt } from "./skills";

export interface ScenarioView {
  slug: string;
  title: string;
  track: string;
  level: number;
  description: string;
  goals: string[];
  starterSimplified: string;
  starterPinyin: string;
  starterEnglish: string;
}

export async function listScenarios(): Promise<ScenarioView[]> {
  const rows = await prisma.conversationScenario.findMany({
    orderBy: [{ level: "asc" }, { slug: "asc" }],
  });
  return rows.map(toView);
}

export async function getScenario(slug: string): Promise<ScenarioView | null> {
  const row = await prisma.conversationScenario.findUnique({ where: { slug } });
  return row ? toView(row) : null;
}

function toView(row: {
  slug: string;
  title: string;
  track: string;
  level: number;
  description: string;
  goals: string;
  starterSimplified: string;
  starterPinyin: string;
  starterEnglish: string;
}): ScenarioView {
  return {
    slug: row.slug,
    title: row.title,
    track: row.track,
    level: row.level,
    description: row.description,
    goals: parseStringList(row.goals),
    starterSimplified: row.starterSimplified,
    starterPinyin: row.starterPinyin,
    starterEnglish: row.starterEnglish,
  };
}

export async function tutorReply(
  slug: string,
  difficulty: Difficulty,
  history: ChatTurn[],
  learnerMessage: string,
): Promise<TutorReply> {
  const scenario = await prisma.conversationScenario.findUnique({
    where: { slug },
  });
  if (!scenario) throw new Error("Scenario not found");

  const tutor = getTutor();
  return tutor.simulateReply({
    title: scenario.title,
    systemBrief: scenario.systemBrief,
    goals: parseStringList(scenario.goals),
    difficulty,
    history,
    learnerMessage,
  });
}

/**
 * Post-hoc conversation review (§20, §56). Records each correction as a Mistake
 * so it feeds the weakness dashboard + review deck (§57), and credits
 * conversation practice minutes.
 */
export async function conversationFeedback(
  userId: string,
  slug: string,
  difficulty: Difficulty,
  history: ChatTurn[],
): Promise<ConversationFeedback> {
  const scenario = await prisma.conversationScenario.findUnique({
    where: { slug },
  });
  if (!scenario) throw new Error("Scenario not found");

  const tutor = getTutor();
  const feedback = await tutor.reviewConversation({
    title: scenario.title,
    systemBrief: scenario.systemBrief,
    goals: parseStringList(scenario.goals),
    difficulty,
    history,
  });

  for (const c of feedback.corrections) {
    await recordMistake(userId, {
      type: c.type || "conversation",
      pattern: c.improved || c.original,
      exampleWrong: c.original,
      exampleRight: c.improved,
      source: "conversation",
    });
  }
  // Conversation exercises speaking; count an attempt (correct if no big errors).
  await recordSkillAttempt(userId, "speaking", feedback.corrections.length === 0);

  // Credit ~2 minutes of conversation practice per feedback session.
  await prisma.profile.update({
    where: { userId },
    data: { conversationMins: { increment: 2 } },
  });

  return feedback;
}
