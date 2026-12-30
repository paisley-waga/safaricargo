import dotenv from "dotenv";
import crypto from "node:crypto";
import { PrismaClient, UserRole, TruckStatus, Currency, ServiceType, CargoType, ShipmentStatus } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const preShellAppEnv = process.env.APP_ENV;
const preVercelEnv = process.env.VERCEL_ENV;
const envFile = process.env.ENV_FILE || ".env";
dotenv.config({ path: envFile, override: true });

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) throw new Error(`DATABASE_URL is missing in ${envFile}.`);

const parsedUrl = new URL(dbUrl);
const isLocal = parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1";

if (preShellAppEnv === "production" || preVercelEnv === "production" || process.env.APP_ENV === "production" || process.env.VERCEL_ENV === "production") {
  throw new Error("BLOCKED: prisma/seed.ts cannot run when APP_ENV or VERCEL_ENV is production.");
}
if (!isLocal && process.env.ALLOW_SEED !== "true") {
  throw new Error("BLOCKED: Set ALLOW_SEED=true explicitly to seed a non-local staging database.");
}

const adminPass = process.env.SEED_ADMIN_PASSWORD || (isLocal ? "SafariSample2026" : "");
const driver1Pass = process.env.SEED_DRIVER1_PASSWORD || (isLocal ? "SafariSample2026" : "");
const driver2Pass = process.env.SEED_DRIVER2_PASSWORD || (isLocal ? "SafariSample2026" : "");

for (const [label, pwd] of [["SEED_ADMIN_PASSWORD", adminPass], ["SEED_DRIVER1_PASSWORD", driver1Pass], ["SEED_DRIVER2_PASSWORD", driver2Pass]]) {
  if (!pwd || (!isLocal && (pwd.length < 12 || pwd === "SafariSample2026"))) {
    throw new Error(`BLOCKED: ${label} must be at least 12 characters and not the local demo password.`);
  }
}

console.log(`[seed] Env file: ${envFile} | APP_ENV=${process.env.APP_ENV || "local"} | Target host: ${parsedUrl.hostname} | Database: ${parsedUrl.pathname.replace("/", "")}`);

const pool = new Pool({ connectionString: dbUrl });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

function makeHash(text: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(text, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}
async function main() {
  const routes = [
    { id: "route-mba-nbo-mla-kla", name: "Mombasa – Nairobi – Malaba – Kampala", origin: "Mombasa", borderPoint: "Malaba", destination: "Kampala", distanceKm: 1169, isCrossBorder: true, isSample: true },
    { id: "route-kla-kat-kgl", name: "Kampala – Katuna/Gatuna – Kigali", origin: "Kampala", borderPoint: "Katuna/Gatuna", destination: "Kigali", distanceKm: 512, isCrossBorder: true, isSample: true },
    { id: "route-kla-ele-jub", name: "Kampala – Elegu/Nimule – Juba", origin: "Kampala", borderPoint: "Elegu/Nimule", destination: "Juba", distanceKm: 645, isCrossBorder: true, isSample: true },
    { id: "route-dar-rus-kgl", name: "Dar es Salaam – Rusumo – Kigali", origin: "Dar es Salaam", borderPoint: "Rusumo", destination: "Kigali", distanceKm: 1470, isCrossBorder: true, isSample: true },
    { id: "route-dar-kob-bjm", name: "Dar es Salaam – Kobero – Bujumbura", origin: "Dar es Salaam", borderPoint: "Kobero", destination: "Bujumbura", distanceKm: 1525, isCrossBorder: true, isSample: true },
    { id: "route-nbo-nam-aru", name: "Nairobi – Namanga – Arusha", origin: "Nairobi", borderPoint: "Namanga", destination: "Arusha", distanceKm: 276, isCrossBorder: true, isSample: true },
  ];
  for (const r of routes) await prisma.route.upsert({ where: { id: r.id }, update: r, create: r });

  const admin = await prisma.user.upsert({ where: { email: "admin@safaricargo.example" }, update: { passwordHash: makeHash(adminPass) }, create: { name: "Wanjiku Kamau (Sample Admin)", email: "admin@safaricargo.example", phone: "+254700000001", passwordHash: makeHash(adminPass), role: UserRole.ADMIN, isSample: true } });
  const d1 = await prisma.user.upsert({ where: { email: "driver1@safaricargo.example" }, update: { passwordHash: makeHash(driver1Pass) }, create: { name: "Juma Odhiambo (Sample Driver)", email: "driver1@safaricargo.example", phone: "+254700000002", passwordHash: makeHash(driver1Pass), role: UserRole.DRIVER, isSample: true } });
  const d2 = await prisma.user.upsert({ where: { email: "driver2@safaricargo.example" }, update: { passwordHash: makeHash(driver2Pass) }, create: { name: "David Musoke (Sample Driver)", email: "driver2@safaricargo.example", phone: "+256700000003", passwordHash: makeHash(driver2Pass), role: UserRole.DRIVER, isSample: true } });
  const t1 = await prisma.truck.upsert({ where: { plateNumber: "KDG 412P" }, update: {}, create: { plateNumber: "KDG 412P", model: "Isuzu FVZ 18-Ton", capacityKg: 18000, status: TruckStatus.IN_TRANSIT, isSample: true } });
  const t2 = await prisma.truck.upsert({ where: { plateNumber: "KDM 889T" }, update: {}, create: { plateNumber: "KDM 889T", model: "Mercedes-Benz Actros 28-Ton", capacityKg: 28000, status: TruckStatus.IN_TRANSIT, isSample: true } });
  await prisma.truck.upsert({ where: { plateNumber: "UAY 304C" }, update: {}, create: { plateNumber: "UAY 304C", model: "Scania P360 26-Ton", capacityKg: 26000, status: TruckStatus.AVAILABLE, isSample: true } });

  const now = new Date();
  await prisma.quote.upsert({
    where: { quoteCode: "QT-2026-SAMPLE" }, update: {},
    create: { quoteCode: "QT-2026-SAMPLE", customerName: "Amani Hardware Ltd (Sample)", customerPhone: "+254711000111", customerEmail: "procurement@amanihardware.example", routeId: "route-nbo-nam-aru", origin: "Nairobi", borderPoint: "Namanga", destination: "Arusha", serviceType: ServiceType.FULL_TRUCKLOAD, cargoType: CargoType.CONSTRUCTION_MATERIALS, weightKg: 14500, estimatedPrice: "95000.00", currency: Currency.KES, isSampleRate: true, expiresAt: new Date(now.getTime() + 7 * 86400000), isSample: true },
  });
  const shipments = [
    { trackingNumber: "SC-2026-8K4M9P", customerName: "Rift Valley Millers (Sample)", customerPhone: "+254722000222", cargoType: CargoType.AGRICULTURAL_PRODUCE, weightKg: 16000, origin: "Mombasa", destination: "Kampala", country: "Uganda", borderPoint: "Malaba", driverId: d1.id, truckId: t1.id, feeAmount: "185000.00", currency: Currency.KES, dueDate: new Date(now.getTime() + 2 * 86400000), currentStatus: ShipmentStatus.AT_BORDER, isLate: false, lateReason: null, lateNextAction: null, history: [
      { status: ShipmentStatus.CREATED, note: "Sample shipment created by dispatch.", h: -48 },
      { status: ShipmentStatus.ASSIGNED, note: "Assigned to Juma Odhiambo and truck KDG 412P.", h: -44 },
      { status: ShipmentStatus.PICKED_UP, note: "Loaded at Mombasa Port warehouse.", h: -36 },
      { status: ShipmentStatus.IN_TRANSIT, note: "Departed Nairobi weighbridge checkpoint.", h: -14 },
      { status: ShipmentStatus.AT_BORDER, note: "Arrived at Malaba One-Stop Border Post.", h: -3 },
    ]},
    { trackingNumber: "SC-2026-3N7W2X", customerName: "Kigali Builders Supply (Sample)", customerPhone: "+250788000333", cargoType: CargoType.CONSTRUCTION_MATERIALS, weightKg: 22000, origin: "Kampala", destination: "Kigali", country: "Rwanda", borderPoint: "Katuna/Gatuna", driverId: d2.id, truckId: t2.id, feeAmount: "2450.00", currency: Currency.USD, dueDate: new Date(now.getTime() - 12 * 3600000), currentStatus: ShipmentStatus.AWAITING_CLEARANCE, isLate: true, lateReason: "Commercial invoice stamp verification delayed at Katuna/Gatuna border.", lateNextAction: "Customs agent submitting revised manifest copy before 14:00 EAT.", history: [
      { status: ShipmentStatus.CREATED, note: "Sample shipment created.", h: -72 },
      { status: ShipmentStatus.PICKED_UP, note: "Picked up from Kampala industrial area.", h: -60 },
      { status: ShipmentStatus.AT_BORDER, note: "Arrived at Katuna/Gatuna border.", h: -20 },
      { status: ShipmentStatus.AWAITING_CLEARANCE, note: "Queued for customs document verification.", h: -16 },
    ]},
    { trackingNumber: "SC-2026-9R5T6H", customerName: "Kilimani Distributors (Sample)", customerPhone: "+254733000444", cargoType: CargoType.GENERAL_DRY_GOODS, weightKg: 8500, origin: "Mombasa", destination: "Nairobi", country: "Kenya", borderPoint: null, driverId: d1.id, truckId: t1.id, feeAmount: "68000.00", currency: Currency.KES, dueDate: new Date(now.getTime() - 48 * 3600000), currentStatus: ShipmentStatus.DELIVERED, isLate: false, lateReason: null, lateNextAction: null, history: [
      { status: ShipmentStatus.CREATED, note: "Domestic sample shipment created.", h: -96 },
      { status: ShipmentStatus.PICKED_UP, note: "Loaded in Mombasa.", h: -84 },
      { status: ShipmentStatus.IN_TRANSIT, note: "In transit along Mombasa-Nairobi highway.", h: -76 },
      { status: ShipmentStatus.DELIVERED, note: "Delivered and signed off at Nairobi depot.", h: -68 },
    ]},
  ];

  for (const s of shipments) {
    const exists = await prisma.shipment.findUnique({ where: { trackingNumber: s.trackingNumber } });
    if (!exists) {
      await prisma.shipment.create({
        data: { trackingNumber: s.trackingNumber, customerName: s.customerName, customerPhone: s.customerPhone, cargoType: s.cargoType, weightKg: s.weightKg, origin: s.origin, destination: s.destination, country: s.country, borderPoint: s.borderPoint, driverId: s.driverId, truckId: s.truckId, feeAmount: s.feeAmount, currency: s.currency, dueDate: s.dueDate, currentStatus: s.currentStatus, isLate: s.isLate, lateReason: s.lateReason, lateNextAction: s.lateNextAction, isSample: true, history: { create: s.history.map((x) => ({ status: x.status, note: x.note, changedByUserId: admin.id, createdAt: new Date(now.getTime() + x.h * 3600000) })) } },
      });
    }
  }
  console.log("Seeded SafariCargo staging sample data successfully.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); await pool.end(); });
