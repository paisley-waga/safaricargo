import { NextRequest, NextResponse } from "next/server";
import { CargoType, Currency, ServiceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { normalizeEastAfricanPhone } from "@/lib/validation";
import crypto from "node:crypto";

function generateQuoteCode(): string {
  const alphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[bytes[i] % alphabet.length];
  return `QT-2026-${code}`;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = await checkRateLimit(`quote:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: `Rate limit reached. Try again in ${rl.retryAfterSec}s.` }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const customerName = String(body?.customerName || "").trim();
  const phone = normalizeEastAfricanPhone(String(body?.customerPhone || ""));
  const customerEmail = String(body?.customerEmail || "").trim() || null;
  const routeId = String(body?.routeId || "").trim() || null;
  const origin = String(body?.origin || "").trim();
  const destination = String(body?.destination || "").trim();
  const borderPoint = String(body?.borderPoint || "").trim() || null;
  const serviceType = String(body?.serviceType || "") as ServiceType;
  const cargoType = String(body?.cargoType || "") as CargoType;
  const weightKg = Number(body?.weightKg);
  const consent = body?.consent === true;

  if (!consent) return NextResponse.json({ error: "Please confirm the privacy consent box before submitting." }, { status: 400 });
  if (!customerName || !phone || !origin || !destination) {
    return NextResponse.json({ error: "Provide your name, a valid East African phone number, origin, and destination." }, { status: 400 });
  }
  if (!Object.values(ServiceType).includes(serviceType) || !Object.values(CargoType).includes(cargoType)) {
    return NextResponse.json({ error: "Select a valid service and cargo type." }, { status: 400 });
  }
  if (!Number.isFinite(weightKg) || weightKg < 50 || weightKg > 40000) {
    return NextResponse.json({ error: "Cargo weight must be between 50 kg and 40,000 kg." }, { status: 400 });
  }

  // Sample rate estimator in KES (explicitly labelled as sample estimate)
  const baseKes = serviceType === "FULL_TRUCKLOAD" ? 65000 : serviceType === "LESS_THAN_TRUCKLOAD" ? 28000 : 18000;
  const weightFactor = Math.round(weightKg * 2.5);
  const borderSurcharge = borderPoint ? 15000 : 0;
  const sampleEstimateKes = baseKes + weightFactor + borderSurcharge;

  const quoteCode = generateQuoteCode();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const quote = await prisma.quote.create({
    data: {
      quoteCode,
      customerName,
      customerPhone: phone,
      customerEmail,
      routeId,
      origin,
      destination,
      borderPoint,
      serviceType,
      cargoType,
      weightKg: Math.round(weightKg),
      estimatedPrice: sampleEstimateKes.toFixed(2),
      currency: Currency.KES,
      isSampleRate: true,
      expiresAt,
      isSample: true,
    },
  });

  return NextResponse.json({ ok: true, quoteCode: quote.quoteCode });
}
