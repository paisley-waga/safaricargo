import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (shipment.currentStatus === "DELIVERED" || shipment.currentStatus === "CANCELLED") {
    return NextResponse.json({ error: "Completed jobs cannot be updated." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const lateReason = String(body?.lateReason || "").trim().slice(0, 240);
  const lateNextAction = String(body?.lateNextAction || "").trim().slice(0, 240);
  const clientEventId = typeof body?.clientEventId === "string" ? body.clientEventId.trim().slice(0, 80) : null;

  if (!lateReason || !lateNextAction) {
    return NextResponse.json({ error: "Provide both the delay reason and next action." }, { status: 400 });
  }

  if (clientEventId) {
    const dup = await prisma.shipmentStatusHistory.findUnique({ where: { clientEventId } });
    if (dup) return NextResponse.json({ ok: true, deduplicated: true });
  }

  await prisma.shipment.update({
    where: { id },
    data: {
      isLate: true,
      lateReason,
      lateNextAction,
      history: {
        create: {
          status: shipment.currentStatus,
          note: `Delay reported by driver: ${lateReason} (Next: ${lateNextAction})`,
          changedByUserId: user.id,
          clientEventId,
        },
      },
    },
  });

  return NextResponse.json({ ok: true });
}
