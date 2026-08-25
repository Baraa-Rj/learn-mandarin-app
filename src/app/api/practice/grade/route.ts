import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { gradeLessonExercise } from "@/services/practice";

const schema = z.object({
  slug: z.string().min(1),
  exerciseId: z.string().min(1),
  response: z.string(),
  // The difficulty the client was served — echoed so the server rebuilds the
  // identical set. Difficulty only shapes which exercises exist, never
  // correctness, so trusting the client here is safe.
  difficulty: z.enum(["supported", "core", "stretch"]).optional(),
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
    const result = await gradeLessonExercise(
      session.user.id,
      parsed.data.slug,
      parsed.data.exerciseId,
      parsed.data.response,
      parsed.data.difficulty ?? "core",
    );
    return NextResponse.json({
      correct: result.correct,
      expected: result.expected,
      feedback: result.feedback,
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
