import { prisma } from "@/db/prisma";

export interface RecordMistakeInput {
  type: string;
  pattern: string;
  itemType?: string;
  itemId?: string;
  exampleWrong?: string;
  exampleRight?: string;
  source?: "exercise" | "conversation" | "writing";
}

// Severity escalates with repetition (§33,§34).
function severityFor(frequency: number): string {
  if (frequency >= 5) return "high";
  if (frequency >= 3) return "medium";
  return "low";
}

/**
 * Record (or increment) a mistake. Repeated mistakes raise frequency + severity
 * so the weakness dashboard and planner can target them.
 */
export async function recordMistake(
  userId: string,
  input: RecordMistakeInput,
) {
  const existing = await prisma.mistake.findUnique({
    where: {
      userId_type_pattern: { userId, type: input.type, pattern: input.pattern },
    },
  });

  if (existing) {
    const frequency = existing.frequency + 1;
    return prisma.mistake.update({
      where: { id: existing.id },
      data: {
        frequency,
        severity: severityFor(frequency),
        resolved: false,
        exampleWrong: input.exampleWrong ?? existing.exampleWrong,
        exampleRight: input.exampleRight ?? existing.exampleRight,
      },
    });
  }

  return prisma.mistake.create({
    data: {
      userId,
      type: input.type,
      pattern: input.pattern,
      itemType: input.itemType ?? null,
      itemId: input.itemId ?? null,
      frequency: 1,
      severity: severityFor(1),
      source: input.source ?? "exercise",
      exampleWrong: input.exampleWrong ?? null,
      exampleRight: input.exampleRight ?? null,
    },
  });
}

/** A correct answer on an item can mark its mistakes resolved. */
export async function resolveMistakes(userId: string, pattern: string) {
  await prisma.mistake.updateMany({
    where: { userId, pattern, resolved: false },
    data: { resolved: true },
  });
}

export async function topMistakes(userId: string, limit = 5) {
  return prisma.mistake.findMany({
    where: { userId, resolved: false },
    orderBy: [{ severity: "desc" }, { frequency: "desc" }],
    take: limit,
  });
}
