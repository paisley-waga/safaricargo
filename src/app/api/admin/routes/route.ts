import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const origin = String(body?.origin || "").trim();
  const borderPoint = String(body?.borderPoint || "").trim() || null;
  const destination = String(body?.destination || "").trim();
  const distanceKm = body?.distanceKm ? Number(body.distanceKm) : null;

  if (!origin || !destination) {
    return NextResponse.json({ error: "Origin and destination are required." }, { status: 400 });
  }

  const name = borderPoint ? `${origin} – ${borderPoint} – ${destination}` : `${origin} – ${destination}`;
  const route = await prisma.route.create({
    data: {
      name,
      origin,
      borderPoint,
      destination,
      distanceKm: distanceKm && Number.isFinite(distanceKm) ? Math.round(distanceKm) : null,
      isCrossBorder: Boolean(borderPoint),
      isSample: true,
    },
  });
  return NextResponse.json({ ok: true, route });
}
