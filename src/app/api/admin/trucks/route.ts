import { NextRequest, NextResponse } from "next/server";
import { TruckStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const plateNumber = String(body?.plateNumber || "").trim().toUpperCase();
  const model = String(body?.model || "").trim();
  const capacityKg = Number(body?.capacityKg);

  if (!plateNumber || !model || !Number.isFinite(capacityKg) || capacityKg <= 0) {
    return NextResponse.json({ error: "Plate number, model, and positive capacity are required." }, { status: 400 });
  }

  const truck = await prisma.truck.create({
    data: { plateNumber, model, capacityKg: Math.round(capacityKg), status: TruckStatus.AVAILABLE, isSample: true },
  });
  return NextResponse.json({ ok: true, truck });
}
