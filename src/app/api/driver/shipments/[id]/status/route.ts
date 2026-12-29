import { NextRequest, NextResponse } from "next/server";
import { DocumentType, ShipmentStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncTruckStatus } from "@/lib/fleet";
import { getValidNextDriverStatuses, isStatusAllowedForShipment } from "@/lib/validation";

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

  if (clientEventId) {
    const duplicate = await prisma.shipmentStatusHistory.findUnique({ where: { clientEventId } });
    if (duplicate) return NextResponse.json({ ok: true, deduplicated: true, shipment });
  }

  const allowedNext = getValidNextDriverStatuses(shipment.currentStatus, shipment.borderPoint);
  if (!allowedNext.includes(nextStatus) || !isStatusAllowedForShipment(nextStatus, shipment.borderPoint)) {
    return NextResponse.json(
      { error: `Cannot change status from ${shipment.currentStatus.replaceAll("_", " ")} to ${nextStatus.replaceAll("_", " ")}.` },
      { status: 400 }
    );
  }

  if (nextStatus === ShipmentStatus.DELIVERED) {
    const podCount = await prisma.document.count({
      where: { shipmentId: id, docType: DocumentType.PROOF_OF_DELIVERY },
    });
    if (podCount === 0) {
      return NextResponse.json(
        { error: "Upload a Proof of Delivery (POD) photo or PDF before marking Delivered." },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.shipment.update({
    where: { id },
    data: {
      currentStatus: nextStatus,
      ...(nextStatus === ShipmentStatus.DELIVERED ? { isLate: false } : {}),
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

  await syncTruckStatus(updated.truckId);
  return NextResponse.json({ ok: true, shipment: updated });
}
