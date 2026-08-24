import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { conversationFeedback } from "@/services/conversation";
import { AITutorRefusalError, AITutorResponseError } from "@/ai";

const schema = z.object({
  slug: z.string().min(1),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  history: z.array(
    z.object({ role: z.enum(["learner", "tutor"]), content: z.string() }),
  ),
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
    const feedback = await conversationFeedback(
      session.user.id,
      parsed.data.slug,
      parsed.data.difficulty,
      parsed.data.history,
    );
    return NextResponse.json({ feedback });
  } catch (err) {
    if (err instanceof AITutorRefusalError || err instanceof AITutorResponseError) {
      return NextResponse.json(
        { error: "Couldn't generate feedback. Please try again." },
        { status: 502 },
      );
    }
    console.error("[conversation/feedback]", err);
    return NextResponse.json({ error: "Tutor unavailable." }, { status: 503 });
  }
}
