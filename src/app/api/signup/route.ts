import { NextResponse } from "next/server";
import { z } from "zod";
import { signupSchema } from "@/domain/profile/types";
import { createUser, EmailInUseError } from "@/services/user";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: z.treeifyError(parsed.error) },
      { status: 422 },
    );
  }

  try {
    const user = await createUser(parsed.data);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err instanceof EmailInUseError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error("[signup] unexpected error", err);
    return NextResponse.json(
      { error: "Could not create account." },
      { status: 500 },
    );
  }
}
