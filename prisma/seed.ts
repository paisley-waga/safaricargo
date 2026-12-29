import "dotenv/config";
import crypto from "node:crypto";
import {
  PrismaClient,
  UserRole,
  TruckStatus,
  Currency,
  ServiceType,
  CargoType,
  ShipmentStatus,
} from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

function hashDemoPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

async function main() {
  const presetRoutes = [
    { id: "route-mba-nbo-mla-kla", name: "Mombasa – Nairobi – Malaba – Kampala", origin: "Mombasa", borderPoint: "Malaba", destination: "Kampala", distanceKm: 1169, isCrossBorder: true, isSample: true },
    { id: "route-kla-kat-kgl", name: "Kampala – Katuna/Gatuna – Kigali", origin: "Kampala", borderPoint: "Katuna/Gatuna", destination: "Kigali", distanceKm: 512, isCrossBorder: true, isSample: true },
    { id: "route-kla-ele-jub", name: "Kampala – Elegu/Nimule – Juba", origin: "Kampala", borderPoint: "Elegu/Nimule", destination: "Juba", distanceKm: 645, isCrossBorder: true, isSample: true },
    { id: "route-dar-rus-kgl", name: "Dar es Salaam – Rusumo – Kigali", origin: "Dar es Salaam", borderPoint: "Rusumo", destination: "Kigali", distanceKm: 1470, isCrossBorder: true, isSample: true },
    { id: "route-dar-kob-bjm", name: "Dar es Salaam – Kobero – Bujumbura", origin: "Dar es Salaam", borderPoint: "Kobero", destination: "Bujumbura", distanceKm: 1525, isCrossBorder: true, isSample: true },
    { id: "route-nbo-nam-aru", name: "Nairobi – Namanga – Arusha", origin: "Nairobi", borderPoint: "Namanga", destination: "Arusha", distanceKm: 276, isCrossBorder: true, isSample: true },
  ];

  for (const r of presetRoutes) {
    await prisma.route.upsert({ where: { id: r.id }, update: r, create: r });
  }

  const demoPasswordHash = hashDemoPassword("DemoPass2026!");

  const admin = await prisma.user.upsert({
    where: { email: "admin@safaricargo.example" },
    update: {},
    create: { name: "Wanjiku Kamau (Sample Admin)", email: "admin@safaricargo.example", phone: "+254700000001", passwordHash: demoPasswordHash, role: UserRole.ADMIN, isSample: true },
  });

  const driverOne = await prisma.user.upsert({
    where: { email: "driver1@safaricargo.example" },
    update: {},
    create: { name: "Juma Odhiambo (Sample Driver)", email: "driver1@safaricargo.example", phone: "+254700000002", passwordHash: demoPasswordHash, role: UserRole.DRIVER, isSample: true },
  });

  const driverTwo = await prisma.user.upsert({
    where: { email: "driver2@safaricargo.example" },
    update: {},
    create: { name: "David Musoke (Sample Driver)", email: "driver2@safaricargo.example", phone: "+256700000003", passwordHash: demoPasswordHash, role: UserRole.DRIVER, isSample: true },
  });
  const shipments = [
    {
      trackingNumber: "SC-2026-8K4M9P", customerName: "Rift Valley Millers (Sample)", customerPhone: "+254722000222",
      cargoType: CargoType.AGRICULTURAL_PRODUCE, weightKg: 16000, origin: "Mombasa", destination: "Kampala",
      country: "Uganda", borderPoint: "Malaba", driverId: driverOne.id, truckId: truckOne.id,
      feeAmount: "185000.00", currency: Currency.KES, dueDate: new Date(now.getTime() + 2 * 86400000),
      currentStatus: ShipmentStatus.AT_BORDER, isLate: false, lateReason: null, lateNextAction: null,
      history: [
        { status: ShipmentStatus.CREATED, note: "Sample shipment created by dispatch.", h: -48 },
        { status: ShipmentStatus.ASSIGNED, note: "Assigned to Juma Odhiambo and truck KDG 412P.", h: -44 },
        { status: ShipmentStatus.PICKED_UP, note: "Loaded at Mombasa Port warehouse.", h: -36 },
        { status: ShipmentStatus.IN_TRANSIT, note: "Departed Nairobi weighbridge checkpoint.", h: -14 },
        { status: ShipmentStatus.AT_BORDER, note: "Arrived at Malaba One-Stop Border Post.", h: -3 },
      ],
    },
    {
      trackingNumber: "SC-2026-3N7W2X", customerName: "Kigali Builders Supply (Sample)", customerPhone: "+250788000333",
      cargoType: CargoType.CONSTRUCTION_MATERIALS, weightKg: 22000, origin: "Kampala", destination: "Kigali",
      country: "Rwanda", borderPoint: "Katuna/Gatuna", driverId: driverTwo.id, truckId: truckTwo.id,
      feeAmount: "2450.00", currency: Currency.USD, dueDate: new Date(now.getTime() - 12 * 3600000),
      currentStatus: ShipmentStatus.AWAITING_CLEARANCE, isLate: true,
      lateReason: "Commercial invoice stamp verification delayed at Katuna/Gatuna border.",
      lateNextAction: "Customs agent submitting revised manifest copy before 14:00 EAT.",
      history: [
        { status: ShipmentStatus.CREATED, note: "Sample shipment created.", h: -72 },
        { status: ShipmentStatus.PICKED_UP, note: "Picked up from Kampala industrial area.", h: -60 },
        { status: ShipmentStatus.AT_BORDER, note: "Arrived at Katuna/Gatuna border.", h: -20 },
        { status: ShipmentStatus.AWAITING_CLEARANCE, note: "Queued for customs document verification.", h: -16 },
      ],
    },
    {
      trackingNumber: "SC-2026-9R5T6H", customerName: "Kilimani Distributors (Sample)", customerPhone: "+254733000444",
      cargoType: CargoType.GENERAL_DRY_GOODS, weightKg: 8500, origin: "Mombasa", destination: "Nairobi",
      country: "Kenya", borderPoint: null, driverId: driverOne.id, truckId: truckOne.id,
      feeAmount: "68000.00", currency: Currency.KES, dueDate: new Date(now.getTime() - 48 * 3600000),
      currentStatus: ShipmentStatus.DELIVERED, isLate: false, lateReason: null, lateNextAction: null,
      history: [
        { status: ShipmentStatus.CREATED, note: "Domestic sample shipment created.", h: -96 },
        { status: ShipmentStatus.PICKED_UP, note: "Loaded in Mombasa.", h: -84 },
        { status: ShipmentStatus.IN_TRANSIT, note: "In transit along Mombasa-Nairobi highway.", h: -76 },
        { status: ShipmentStatus.DELIVERED, note: "Delivered and signed off at Nairobi depot.", h: -68 },
      ],
    },
  ];

  for (const s of shipments) {
    const exists = await prisma.shipment.findUnique({ where: { trackingNumber: s.trackingNumber } });
    if (!exists) {
      await prisma.shipment.create({
        data: {
          trackingNumber: s.trackingNumber, customerName: s.customerName, customerPhone: s.customerPhone,
          cargoType: s.cargoType, weightKg: s.weightKg, origin: s.origin, destination: s.destination,
          country: s.country, borderPoint: s.borderPoint, driverId: s.driverId, truckId: s.truckId,
          feeAmount: s.feeAmount, currency: s.currency, dueDate: s.dueDate, currentStatus: s.currentStatus,
          isLate: s.isLate, lateReason: s.lateReason, lateNextAction: s.lateNextAction, isSample: true,
          history: { create: s.history.map((x) => ({ status: x.status, note: x.note, changedByUserId: admin.id, createdAt: new Date(now.getTime() + x.h * 3600000) })) },
        },
      });
    }
  }
  console.log("Seeded SafariCargo sample data successfully.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); await pool.end(); });
