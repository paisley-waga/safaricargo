import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = await checkRateLimit(`track:${ip}`, 25, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: `Too many lookups. Try again in ${rl.retryAfterSec}s.` }, { status: 429 });
  }

  const code = (req.nextUrl.searchParams.get("code") || "").trim().toUpperCase();
  if (!/^SC-\d{4}-[A-Z0-9]{6}$/.test(code)) {
    return NextResponse.json({ error: "Enter a valid tracking code (example: SC-2026-8K4M9P)." }, { status: 400 });
  }

  // Privacy rule: select ONLY public status & corridor fields — zero customer, driver, truck, or fee details
  const shipment = await prisma.shipment.findUnique({
    where: { trackingNumber: code },
    select: {
      trackingNumber: true,
      origin: true,
      destination: true,
      borderPoint: true,
      currentStatus: true,
      isLate: true,
      isSample: true,
      dueDate: true,
      history: {
        orderBy: { createdAt: "desc" },
        select: { id: true, status: true, note: true, createdAt: true },
      },
    },
  });

  if (!shipment) {
    return NextResponse.json({ error: "No shipment found for that tracking number." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, shipment });
}
