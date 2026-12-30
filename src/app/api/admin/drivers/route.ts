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

  if (!name || !email || !phone || password.length < 8) {
    return NextResponse.json({ error: "Name, email, valid East African phone, and 8+ char password are required." }, { status: 400 });
  }

  const created = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      passwordHash: hashPassword(password),
      role: UserRole.DRIVER,
      isSample: true,
    },
    select: { id: true, name: true, email: true, phone: true, isActive: true },
  });

  return NextResponse.json({ ok: true, driver: created });
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const drivers = await prisma.user.findMany({
    where: { role: "DRIVER" },
    select: { id: true, name: true, email: true, phone: true, isActive: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ drivers });
}
