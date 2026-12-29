import { NextRequest, NextResponse } from "next/server";
import { DocumentType, ShipmentStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncTruckStatus } from "@/lib/fleet";
import { isStatusAllowedForShipment } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const existing = await prisma.shipment.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Shipment not found." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const nextStatus = (body?.status || existing.currentStatus) as ShipmentStatus;
  const note = typeof body?.note === "string" ? body.note.trim() : "";
  const driverId = body?.driverId !== undefined ? (body.driverId || null) : existing.driverId;
  const truckId = body?.truckId !== undefined ? (body.truckId || null) : existing.truckId;
  const isLate = typeof body?.isLate === "boolean" ? body.isLate : existing.isLate;
  const lateReason = typeof body?.lateReason === "string" ? body.lateReason.trim() : existing.lateReason;
  const lateNextAction = typeof body?.lateNextAction === "string" ? body.lateNextAction.trim() : existing.lateNextAction;

  if (!Object.values(ShipmentStatus).includes(nextStatus)) {
    return NextResponse.json({ error: "Invalid shipment status." }, { status: 400 });
  }
  if (!isStatusAllowedForShipment(nextStatus, existing.borderPoint)) {
    return NextResponse.json(
      { error: "Border statuses apply only to cross-border shipments with a border post." },
      { status: 400 }
    );
  }
  if (isLate && (!lateReason || !lateNextAction)) {
    return NextResponse.json(
      { error: "Late shipments require both a reason and a next action." },
      { status: 400 }
    );
  }
  if (nextStatus === ShipmentStatus.DELIVERED && existing.currentStatus !== ShipmentStatus.DELIVERED) {
    const podCount = await prisma.document.count({
      where: { shipmentId: id, docType: DocumentType.PROOF_OF_DELIVERY },
    });
    if (podCount === 0) {
      return NextResponse.json(
        { error: "Upload a Proof of Delivery (POD) document before marking Delivered." },
        { status: 400 }
      );
    }
  }

  const statusChanged = nextStatus !== existing.currentStatus;
  const updated = await prisma.shipment.update({
    where: { id },
    data: {
      currentStatus: nextStatus,
      driverId,
      truckId,
      isLate: nextStatus === ShipmentStatus.DELIVERED ? false : isLate,
      lateReason: isLate && nextStatus !== ShipmentStatus.DELIVERED ? lateReason : null,
      lateNextAction: isLate && nextStatus !== ShipmentStatus.DELIVERED ? lateNextAction : null,
      ...(statusChanged || note
        ? {
            history: {
              create: {
                status: nextStatus,
                note: note || `Status updated to ${nextStatus.replaceAll("_", " ")}.`,
                changedByUserId: user.id,
              },
            },
          }
        : {}),
    },
  });

  await syncTruckStatus(existing.truckId);
  await syncTruckStatus(updated.truckId);
  return NextResponse.json({ ok: true, shipment: updated });
}
