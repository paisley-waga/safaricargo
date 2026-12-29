import { NextRequest, NextResponse } from "next/server";
import { ShipmentStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isStatusAllowedForShipment } from "@/lib/validation";

const DRIVER_ALLOWED_STATUSES = new Set<ShipmentStatus>([
  ShipmentStatus.PICKED_UP,
  ShipmentStatus.IN_TRANSIT,
  ShipmentStatus.AT_BORDER,
  ShipmentStatus.AWAITING_CLEARANCE,
  ShipmentStatus.CLEARED,
  ShipmentStatus.DELIVERED,
]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "DRIVER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const shipment = await prisma.shipment.findUnique({ where: { id } });
  if (!shipment) return NextResponse.json({ error: "Shipment not found." }, { status: 404 });
  if (shipment.driverId !== user.id) {
    return NextResponse.json({ error: "You can only update your own assigned jobs." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const nextStatus = String(body?.status || "") as ShipmentStatus;
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 300) : "";
  const clientEventId = typeof body?.clientEventId === "string" ? body.clientEventId.trim().slice(0, 80) : null;

  if (!DRIVER_ALLOWED_STATUSES.has(nextStatus)) {
    return NextResponse.json({ error: "Invalid status for driver update." }, { status: 400 });
  }
  if (!isStatusAllowedForShipment(nextStatus, shipment.borderPoint)) {
    return NextResponse.json({ error: "Border statuses apply only to cross-border routes." }, { status: 400 });
  }

  if (clientEventId) {
    const duplicate = await prisma.shipmentStatusHistory.findUnique({ where: { clientEventId } });
    if (duplicate) {
      return NextResponse.json({ ok: true, deduplicated: true, shipment });
    }
  }

  const updated = await prisma.shipment.update({
    where: { id },
    data: {
      currentStatus: nextStatus,
      history: {
        create: {
          status: nextStatus,
          note: note || `Driver updated status to ${nextStatus.replaceAll("_", " ")}.`,
          changedByUserId: user.id,
          clientEventId,
        },
      },
    },
  });

  return NextResponse.json({ ok: true, shipment: updated });
}
