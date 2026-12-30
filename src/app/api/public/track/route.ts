import { NextRequest, NextResponse } from "next/server";
import { ShipmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const PUBLIC_STATUS_SUMMARY: Record<ShipmentStatus, string> = {
  CREATED: "Shipment registered in dispatch system.",
  ASSIGNED: "Vehicle and driver assigned.",
  PICKED_UP: "Cargo collected at origin.",
  IN_TRANSIT: "Shipment moving along corridor.",
  AT_BORDER: "Arrived at border crossing point.",
  AWAITING_CLEARANCE: "Queued for customs clearance.",
  CLEARED: "Customs clearance completed.",
  DELIVERED: "Shipment delivered at destination.",
  CANCELLED: "Shipment cancelled.",
};

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = await checkRateLimit(`track:${ip}`, 25, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: `Too many lookups. Try again in ${rl.retryAfterSec}s.` }, { status: 429 });
  }

  const code = String(req.nextUrl.searchParams.get("code") || "").trim().toUpperCase();
  if (!/^SC-\d{4}-[A-Z0-9]{4,10}$/.test(code)) {
    return NextResponse.json({ error: "Enter a valid tracking code (e.g. SC-2026-8K4M9P)." }, { status: 400 });
  }

  const shipment = await prisma.shipment.findUnique({
    where: { trackingNumber: code },
    select: {
      trackingNumber: true,
      origin: true,
      destination: true,
      country: true,
      borderPoint: true,
      cargoType: true,
      weightKg: true,
      dueDate: true,
      currentStatus: true,
      isLate: true,
      isSample: true,
      updatedAt: true,
      history: {
        orderBy: { createdAt: "asc" },
        select: { id: true, status: true, createdAt: true },
      },
    },
  });

  if (!shipment) {
    return NextResponse.json({ error: "No shipment found with that tracking code." }, { status: 404 });
  }

  return NextResponse.json({
    shipment: {
      ...shipment,
      history: shipment.history.map((h) => ({
        id: h.id,
        status: h.status,
        note: PUBLIC_STATUS_SUMMARY[h.status] || "Checkpoint updated.",
        createdAt: h.createdAt,
      })),
    },
  });
}
