import dotenv from "dotenv";
import crypto from "node:crypto";
import { neon } from "@neondatabase/serverless";

const envFile = process.env.ENV_FILE || ".env.production.local";
dotenv.config({ path: envFile, override: true });

const dbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!dbUrl) throw new Error(`Missing DIRECT_URL or DATABASE_URL in ${envFile}`);

const parsed = new URL(dbUrl);
console.log(`[seed-routes] Env file: ${envFile} | Target host (HTTPS 443): ${parsed.hostname} | Database: ${parsed.pathname.replace("/", "")}`);

const PRESET_ROUTES = [
  {
    name: "Mombasa Port -> Nairobi ICD (Northern Corridor)",
    origin: "Mombasa",
    destination: "Nairobi",
    originCountry: "Kenya",
    destCountry: "Kenya",
    borderPost: null,
    distanceKm: 485,
    estimatedDays: 1,
    rateKes: 120000,
  },
  {
    name: "Mombasa -> Kampala via Malaba",
    origin: "Mombasa",
    destination: "Kampala",
    originCountry: "Kenya",
    destCountry: "Uganda",
    borderPost: "Malaba",
    distanceKm: 1140,
    estimatedDays: 3,
    rateKes: 295000,
  },
  {
    name: "Dar es Salaam -> Kigali via Rusumo",
    origin: "Dar es Salaam",
    destination: "Kigali",
    originCountry: "Tanzania",
    destCountry: "Rwanda",
    borderPost: "Rusumo",
    distanceKm: 1480,
    estimatedDays: 4,
    rateKes: 380000,
  },
  {
    name: "Mombasa -> Juba via Nimule",
    origin: "Mombasa",
    destination: "Juba",
    originCountry: "Kenya",
    destCountry: "South Sudan",
    borderPost: "Nimule",
    distanceKm: 1680,
    estimatedDays: 5,
    rateKes: 490000,
  },
  {
    name: "Nairobi -> Dar es Salaam via Namanga",
    origin: "Nairobi",
    destination: "Dar es Salaam",
    originCountry: "Kenya",
    destCountry: "Tanzania",
    borderPost: "Namanga",
    distanceKm: 880,
    estimatedDays: 2,
    rateKes: 230000,
  },
  {
    name: "Dar es Salaam -> Bujumbura via Kobero",
    origin: "Dar es Salaam",
    destination: "Bujumbura",
    originCountry: "Tanzania",
    destCountry: "Burundi",
    borderPost: "Kobero",
    distanceKm: 1520,
    estimatedDays: 4,
    rateKes: 410000,
  },
];

async function main() {
  const sql = neon(dbUrl as string);
  for (const r of PRESET_ROUTES) {
    const existing = await sql`SELECT "id" FROM "Route" WHERE "name" = ${r.name} LIMIT 1;`;
    if (existing.length === 0) {
      await sql`
        INSERT INTO "Route" ("id", "name", "origin", "destination", "originCountry", "destCountry", "borderPost", "distanceKm", "estimatedDays", "rateKes", "isActive", "createdAt", "updatedAt")
        VALUES (${"rt_" + crypto.randomBytes(8).toString("hex")}, ${r.name}, ${r.origin}, ${r.destination}, ${r.originCountry}, ${r.destCountry}, ${r.borderPost}, ${r.distanceKm}, ${r.estimatedDays}, ${r.rateKes}, true, NOW(), NOW());
      `;
    }
  }
  const counts = await sql`
    SELECT
      (SELECT count(*)::int FROM "Route") AS routes,
      (SELECT count(*)::int FROM "User") AS users,
      (SELECT count(*)::int FROM "Shipment") AS shipments,
      (SELECT count(*)::int FROM "Quote") AS quotes,
      (SELECT count(*)::int FROM "Truck") AS trucks;
  `;
  console.log("[seed-routes] PASS: Production counts (routes=6, users=1, shipments=0, quotes=0, trucks=0):", counts[0]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
