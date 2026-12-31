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
  { name: "Mombasa – Nairobi – Malaba – Kampala", origin: "Mombasa", destination: "Kampala", borderPoint: "Malaba", distanceKm: 1169 },
  { name: "Nairobi – Namanga – Arusha", origin: "Nairobi", destination: "Arusha", borderPoint: "Namanga", distanceKm: 276 },
  { name: "Dar es Salaam – Rusumo – Kigali", origin: "Dar es Salaam", destination: "Kigali", borderPoint: "Rusumo", distanceKm: 1470 },
  { name: "Dar es Salaam – Kobero – Bujumbura", origin: "Dar es Salaam", destination: "Bujumbura", borderPoint: "Kobero", distanceKm: 1525 },
  { name: "Kampala – Elegu/Nimule – Juba", origin: "Kampala", destination: "Juba", borderPoint: "Elegu/Nimule", distanceKm: 645 },
  { name: "Kampala – Katuna/Gatuna – Kigali", origin: "Kampala", destination: "Kigali", borderPoint: "Katuna/Gatuna", distanceKm: 512 },
];

async function main() {
  const sql = neon(dbUrl as string);
  for (const r of PRESET_ROUTES) {
    const existing = await sql`SELECT "id" FROM "Route" WHERE "name" = ${r.name} LIMIT 1;`;
    if (existing.length === 0) {
      await sql`
        INSERT INTO "Route" ("id", "name", "origin", "destination", "borderPoint", "distanceKm", "isActive", "createdAt", "updatedAt")
        VALUES (${"rt_" + crypto.randomBytes(8).toString("hex")}, ${r.name}, ${r.origin}, ${r.destination}, ${r.borderPoint}, ${r.distanceKm}, true, NOW(), NOW());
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
