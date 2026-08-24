import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getVocabularyDetail } from "@/domain/content/repository";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const word = new URL(req.url).searchParams.get("word") ?? "";
  if (!word) return NextResponse.json({ error: "Missing word" }, { status: 422 });
  const detail = await getVocabularyDetail(word);
  if (!detail) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ detail });
}
