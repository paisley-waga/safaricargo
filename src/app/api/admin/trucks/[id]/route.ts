import { NextRequest, NextResponse } from "next/server";
import { TruckStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncTruckStatus } from "@/lib/fleet";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const truck = await prisma.truck.findUnique({ where: { id } });
  if (!truck) {
    return NextResponse.json({ error: "Truck not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const plateNumber = typeof body?.plateNumber === "string" ? body.plateNumber.trim().toUpperCase() : truck.plateNumber;
  const model = typeof body?.model === "string" ? body.model.trim() : truck.model;
  const capacityKg = body?.capacityKg !== undefined ? Number(body.capacityKg) : truck.capacityKg;
  const deactivate = typeof body?.deactivate === "boolean" ? body.deactivate : undefined;

  if (!plateNumber || !model || !Number.isFinite(capacityKg) || capacityKg < 100) {
    return NextResponse.json({ error: "Provide a valid plate number, model, and capacity (at least 100 kg)." }, { status: 400 });
  }

  let nextStatus: TruckStatus = truck.status;
  if (deactivate === true) nextStatus = TruckStatus.OUT_OF_SERVICE;
  if (deactivate === false) nextStatus = TruckStatus.AVAILABLE;

  const updated = await prisma.truck.update({
    where: { id },
    data: { plateNumber, model, capacityKg: Math.round(capacityKg), status: nextStatus },
  });

  if (deactivate === false) {
    await syncTruckStatus(id);
  }

  return NextResponse.json({ ok: true, truck: updated });
}
