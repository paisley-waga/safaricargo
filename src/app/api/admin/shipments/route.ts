import { NextRequest, NextResponse } from "next/server";
import { CargoType, Currency, ShipmentStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncTruckStatus } from "@/lib/fleet";
import { generateTrackingCode, normalizeEastAfricanPhone } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const customerName = String(body?.customerName || "").trim();
  const phone = normalizeEastAfricanPhone(String(body?.customerPhone || ""));
  const cargoType = String(body?.cargoType || "") as CargoType;
  const weightKg = Number(body?.weightKg);
  const origin = String(body?.origin || "").trim();
  const destination = String(body?.destination || "").trim();
  const country = String(body?.country || "").trim();
  const borderPoint = String(body?.borderPoint || "").trim() || null;
  const driverId = String(body?.driverId || "").trim() || null;
  const truckId = String(body?.truckId || "").trim() || null;
  const feeAmount = Number(body?.feeAmount);
  const currency = String(body?.currency || "KES") as Currency;
  const dueDateRaw = String(body?.dueDate || "");

  if (!customerName || !phone || !origin || !destination || !country || !dueDateRaw) {
    return NextResponse.json({ error: "Fill all required customer, route, and due date fields." }, { status: 400 });
  }
  if (!Object.values(CargoType).includes(cargoType) || !Object.values(Currency).includes(currency)) {
    return NextResponse.json({ error: "Invalid cargo type or currency." }, { status: 400 });
  }
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(feeAmount) || feeAmount < 0) {
    return NextResponse.json({ error: "Weight and fee must be valid positive numbers." }, { status: 400 });
  }

  if (driverId) {
    const drv = await prisma.user.findUnique({ where: { id: driverId }, select: { role: true, isActive: true } });
    if (!drv || drv.role !== "DRIVER" || !drv.isActive) {
      return NextResponse.json({ error: "Selected driver is inactive or invalid." }, { status: 400 });
    }
  }
  if (truckId) {
    const trk = await prisma.truck.findUnique({ where: { id: truckId }, select: { status: true } });
    if (!trk || trk.status === "MAINTENANCE") {
      return NextResponse.json({ error: "Selected truck is deactivated or invalid." }, { status: 400 });
    }
  }

  let trackingNumber = generateTrackingCode();
  for (let i = 0; i < 5; i++) {
    const exists = await prisma.shipment.findUnique({ where: { trackingNumber } });
    if (!exists) break;
    trackingNumber = generateTrackingCode();
  }

  const initialStatus = driverId ? ShipmentStatus.ASSIGNED : ShipmentStatus.CREATED;
  const shipment = await prisma.shipment.create({
    data: {
      trackingNumber,
      customerName,
      customerPhone: phone,
      cargoType,
      weightKg: Math.round(weightKg),
      origin,
      destination,
      country,
      borderPoint,
      driverId,
      truckId,
      feeAmount: feeAmount.toFixed(2),
      currency,
      dueDate: new Date(dueDateRaw),
      currentStatus: initialStatus,
      isSample: true,
      history: {
        create: {
          status: initialStatus,
          note: driverId ? "Shipment created and assigned to driver." : "Shipment created by dispatch.",
          changedByUserId: user.id,
        },
      },
    },
  });

  await syncTruckStatus(shipment.truckId);
  return NextResponse.json({ ok: true, shipment }, { status: 201 });
}
