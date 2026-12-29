import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "sc_session";

function decodePayload(token: string): { userId?: string; role?: string; exp?: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  try {
    const json = atob(parts[0].replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = token ? decodePayload(token) : null;
  const isValid =
    payload &&
    typeof payload.userId === "string" &&
    (payload.role === "ADMIN" || payload.role === "DRIVER") &&
    typeof payload.exp === "number" &&
    payload.exp > Math.floor(Date.now() / 1000);

  if (pathname.startsWith("/admin")) {
    if (!isValid) return NextResponse.redirect(new URL("/login", req.url));
    if (payload.role !== "ADMIN") return NextResponse.redirect(new URL("/driver", req.url));
  }

  if (pathname.startsWith("/driver")) {
    if (!isValid) return NextResponse.redirect(new URL("/login", req.url));
    if (payload.role !== "DRIVER") return NextResponse.redirect(new URL("/admin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/driver/:path*"],
};
