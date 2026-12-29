import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "./lib/session";
import { prisma } from "./lib/prisma";

function redirectToLogin(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.set(SESSION_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isAdminPath = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  const isDriverPath = pathname.startsWith("/driver") || pathname.startsWith("/api/driver");
  const isDocPath = pathname.startsWith("/api/documents");

  if (!isAdminPath && !isDriverPath && !isDocPath) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return redirectToLogin(req);
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { isActive: true, role: true },
  });

  if (!dbUser || !dbUser.isActive || dbUser.role !== session.role) {
    if (pathname.startsWith("/api/")) {
      const res = NextResponse.json({ error: "Account deactivated or unauthorized" }, { status: 403 });
      res.cookies.set(SESSION_COOKIE_NAME, "", { path: "/", maxAge: 0 });
      return res;
    }
    return redirectToLogin(req);
  }

  if (isAdminPath && dbUser.role !== "ADMIN") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/driver", req.url));
  }

  if (isDriverPath && dbUser.role !== "DRIVER") {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/admin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/driver/:path*", "/api/admin/:path*", "/api/driver/:path*", "/api/documents/:path*"],
};
