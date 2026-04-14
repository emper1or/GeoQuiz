import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/** Must match cookies in `lib/auth.ts` (kept literal here for Edge bundle). */
const ACCESS_COOKIE = "gq_access";
const AUTH_COOKIE = "gq_auth";

const PROTECTED_PREFIXES = ["/teacher"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (!needsAuth) {
    return NextResponse.next();
  }
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const authMarker = request.cookies.get(AUTH_COOKIE)?.value;
  if (!accessToken && !authMarker) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/teacher", "/teacher/:path*"],
};
