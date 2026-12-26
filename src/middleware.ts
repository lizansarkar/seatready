import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

const STUDENT_PROTECTED_PREFIXES = ["/dashboard", "/results", "/mistakes", "/exam", "/account"];
const EXAM_TAKE_ROUTE_RE = /^\/exams\/[^/]+\/take(?:\/.*)?$/;

function buildLoginRedirect(reqUrl: URL): NextResponse {
  const loginUrl = new URL("/login", reqUrl.origin);
  const callbackTarget = `${reqUrl.pathname}${reqUrl.search}`;
  loginUrl.searchParams.set("callbackUrl", callbackTarget);
  return NextResponse.redirect(loginUrl);
}

export default auth((req) => {
  const { nextUrl } = req;
  const pathname = nextUrl.pathname;
  const session = req.auth;
  const isAuthenticated = Boolean(session?.user?.id);
  const role = session?.user?.role;

  // Admin API routes: strict JSON 401/403
  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
    if (!isAuthenticated) {
      return NextResponse.json(
        { error: "Authentication required", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }
    if (role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required", code: "FORBIDDEN" },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  // Admin UI routes: redirect unauthenticated to login, non-admin to dashboard
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isAuthenticated) {
      return buildLoginRedirect(nextUrl);
    }
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", nextUrl.origin));
    }
    return NextResponse.next();
  }

  // Protected student UI routes
  const isStudentProtected =
    STUDENT_PROTECTED_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    ) || EXAM_TAKE_ROUTE_RE.test(pathname);

  if (isStudentProtected && !isAuthenticated) {
    return buildLoginRedirect(nextUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/dashboard/:path*",
    "/exams/:examId/take",
    "/exams/:examId/take/:path*",
    "/results/:path*",
    "/mistakes/:path*",
    "/exam/:path*",
    "/account/:path*",
  ],
};
