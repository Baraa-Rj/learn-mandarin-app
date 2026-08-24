import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { introduceLessonItems } from "@/services/learn";

const schema = z.object({ lessonId: z.string().min(1) });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 422 });
  }

  const { created, feedback } = await introduceLessonItems(
    session.user.id,
    parsed.data.lessonId,
  );
  return NextResponse.json({ ok: true, created, feedback });
}
