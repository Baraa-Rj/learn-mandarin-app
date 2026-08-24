import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getGamificationSummary } from "@/services/gamification";

/** Read-only snapshot for the HUD / dashboard. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await getGamificationSummary(session.user.id);
  return NextResponse.json(summary);
}
