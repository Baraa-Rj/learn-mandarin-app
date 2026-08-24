import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { recordSkillAttempt } from "@/services/skills";
import { recordActivity } from "@/services/gamification";
import { XP } from "@/domain/gamification/xp";
import { dayKey } from "@/domain/gamification/day";

const schema = z.object({
  correct: z.boolean(),
  // Phrase practiced — used only to key XP idempotency (one grant per phrase/day).
  phrase: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 422 });
  }
  const userId = session.user.id;
  // A speaking attempt informs both speaking and pronunciation skills.
  await recordSkillAttempt(userId, "speaking", parsed.data.correct);
  await recordSkillAttempt(userId, "pronunciation", parsed.data.correct);

  // XP for a good attempt, once per phrase per day (prevents rapid-tap farming
  // while still rewarding genuine repeated speaking practice on new phrases).
  const now = new Date();
  const key = parsed.data.phrase ? parsed.data.phrase : "attempt";
  const feedback = await recordActivity(
    userId,
    "speak",
    `${key}:${dayKey(now)}`,
    parsed.data.correct ? XP.speakCorrect : 0,
    { countsAsStudy: true, now },
  );

  return NextResponse.json({ ok: true, feedback });
}
