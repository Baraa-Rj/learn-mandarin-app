import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { gradeCard } from "@/services/review";

const schema = z.object({
  cardId: z.string().min(1),
  rating: z.enum(["again", "hard", "good", "easy"]),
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

  try {
    const { next, feedback } = await gradeCard(
      session.user.id,
      parsed.data.cardId,
      parsed.data.rating,
    );
    return NextResponse.json({
      ok: true,
      due: next.due,
      state: next.state,
      feedback,
    });
  } catch {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
}
