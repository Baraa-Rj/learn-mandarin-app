import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { tutorReply } from "@/services/conversation";
import { AITutorRefusalError, AITutorResponseError } from "@/ai";

const schema = z.object({
  slug: z.string().min(1),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  history: z.array(
    z.object({
      role: z.enum(["learner", "tutor"]),
      content: z.string(),
    }),
  ),
  learnerMessage: z.string().min(1),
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
    const reply = await tutorReply(
      parsed.data.slug,
      parsed.data.difficulty,
      parsed.data.history,
      parsed.data.learnerMessage,
    );
    return NextResponse.json({ reply });
  } catch (err) {
    if (err instanceof AITutorRefusalError) {
      return NextResponse.json(
        { error: "The tutor couldn't respond to that. Try rephrasing." },
        { status: 422 },
      );
    }
    if (err instanceof AITutorResponseError) {
      return NextResponse.json(
        { error: "The tutor gave an unusable response. Please try again." },
        { status: 502 },
      );
    }
    console.error("[conversation/reply]", err);
    return NextResponse.json({ error: "Tutor unavailable." }, { status: 503 });
  }
}
