import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { recordSpeakingAttempt } from "@/services/speaking";

const schema = z.object({
  correct: z.boolean(),
  // Phrase practiced — used to key XP idempotency (one grant per phrase/day).
  phrase: z.string().max(200).optional(),
  // The underlying learning item, so a missed phrase re-enters review (§57).
  itemType: z.enum(["vocabulary", "sentence"]).optional(),
  itemId: z.string().max(64).optional(),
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

  const { feedback } = await recordSpeakingAttempt(session.user.id, parsed.data);
  return NextResponse.json({ ok: true, feedback });
}
