import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { normalizeEastAfricanPhone } from "@/lib/validation";

export async function GET() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const drivers = await prisma.user.findMany({
    where: { role: "DRIVER" },
    select: { id: true, name: true, email: true, phone: true, isActive: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ drivers });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const phone = normalizeEastAfricanPhone(String(body?.phone || ""));
  const password = String(body?.password || "");

  if (name.length < 2 || !email.includes("@") || !phone || password.length < 8) {
    return NextResponse.json(
      { error: "Name, valid email, East African phone, and 8+ character password are required." },
      { status: 400 }
    );
  }

  try {
    const driver = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        role: UserRole.DRIVER,
        isActive: true,
        isSample: false,
      },
      select: { id: true, name: true, email: true, phone: true, isActive: true },
    });
    return NextResponse.json({ ok: true, driver }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Email or phone already exists." }, { status: 409 });
  }
}
