import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/db/prisma";
import {
  DAILY_MINUTES,
  LEARNING_GOALS,
  PINYIN_MODES,
} from "@/domain/profile/types";

const schema = z.object({
  pinyinMode: z.enum(PINYIN_MODES).optional(),
  dailyMinutes: z.coerce
    .number()
    .refine((n) => (DAILY_MINUTES as readonly number[]).includes(n))
    .optional(),
  learningGoal: z.enum(LEARNING_GOALS).optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings" }, { status: 422 });
  }
  await prisma.profile.update({
    where: { userId: session.user.id },
    data: parsed.data,
  });
  return NextResponse.json({ ok: true });
}
