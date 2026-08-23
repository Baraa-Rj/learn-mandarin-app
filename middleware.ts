import { auth } from "@/auth";
import { NextResponse } from "next/server";

// Route protection. Everything under the app is gated except auth pages, the
// landing page, health check, and Next internals.
const PUBLIC_PREFIXES = ["/login", "/signup", "/api/auth", "/api/signup", "/api/health"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublic =
    pathname === "/" ||
    PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (isPublic) return NextResponse.next();

  if (!req.auth) {
    const url = new URL("/login", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export const config = {
  // Skip Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg).*)"],
};
