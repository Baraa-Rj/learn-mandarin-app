import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { addItemToReview } from "@/services/review";

const schema = z.object({
  itemType: z.enum(["vocabulary", "character", "grammar", "listening"]),
  itemId: z.string().min(1),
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
  const result = await addItemToReview(
    session.user.id,
    parsed.data.itemType,
    parsed.data.itemId,
  );
  return NextResponse.json(result);
}
