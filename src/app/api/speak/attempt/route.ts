import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { recordSkillAttempt } from "@/services/skills";

const schema = z.object({ correct: z.boolean() });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 422 });
  }
  // A speaking attempt informs both speaking and pronunciation skills.
  await recordSkillAttempt(session.user.id, "speaking", parsed.data.correct);
  await recordSkillAttempt(session.user.id, "pronunciation", parsed.data.correct);
  return NextResponse.json({ ok: true });
}
