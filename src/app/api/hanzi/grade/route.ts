import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { gradeHanziDrill } from "@/services/hanzi";

const schema = z.object({
  charId: z.string().min(1),
  drillType: z.enum(["recognize", "produce", "build"]),
  response: z.string(),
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
    const result = await gradeHanziDrill(
      session.user.id,
      parsed.data.charId,
      parsed.data.drillType,
      parsed.data.response,
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
