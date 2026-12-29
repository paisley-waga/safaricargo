import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeEastAfricanPhone } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const driver = await prisma.user.findUnique({ where: { id } });
  if (!driver || driver.role !== "DRIVER") {
    return NextResponse.json({ error: "Driver not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : driver.name;
  const phoneRaw = typeof body?.phone === "string" ? body.phone.trim() : driver.phone;
  const phone = normalizeEastAfricanPhone(phoneRaw);
  const isActive = typeof body?.isActive === "boolean" ? body.isActive : driver.isActive;

  if (!name || !phone) {
    return NextResponse.json({ error: "Provide a valid driver name and East African phone number." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { name, phone, isActive },
    select: { id: true, name: true, email: true, phone: true, isActive: true },
  });

  return NextResponse.json({ ok: true, driver: updated });
}
