import { NextResponse } from "next/server";

// Liveness endpoint. Confirms the app + AI provider mode without leaking secrets.
export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "learn-mandarin-app",
    aiProvider: process.env.ANTHROPIC_API_KEY ? "anthropic" : "mock",
    time: new Date().toISOString(),
  });
}
