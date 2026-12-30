import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { SESSION_COOKIE_NAME, signSession } from "@/lib/session";
import { checkRateLimit } from "@/lib/rate-limit";

function isSecureRequest(req: NextRequest): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return (
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https" ||
    Boolean(process.env.VERCEL)
  );
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const rl = await checkRateLimit(`login:${ip}:${email}`, 8, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many sign-in attempts. Try again in ${rl.retryAfterSec} seconds.` },
      { status: 429 }
    );
  }

  if (!email || !password) {
    return NextResponse.json({ error: "Enter both email and password." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user && user.isActive ? verifyPassword(password, user.passwordHash) : false;

  if (!user || !valid) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const token = signSession({ userId: user.id, role: user.role });
  const res = NextResponse.json({
    ok: true,
    role: user.role,
    redirectTo: user.role === "ADMIN" ? "/admin" : "/driver",
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(req),
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return res;
}
