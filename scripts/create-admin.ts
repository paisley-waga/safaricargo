import dotenv from "dotenv";
import crypto from "node:crypto";
import { PrismaClient, UserRole } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const envFile = process.env.ENV_FILE || ".env.production.local";
dotenv.config({ path: envFile, override: true });

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) throw new Error(`Missing DATABASE_URL in ${envFile}`);

const parsed = new URL(dbUrl);
console.log(`[create-admin] Env file: ${envFile} | Target host: ${parsed.hostname} | Database: ${parsed.pathname.replace("/", "")}`);

const name = String(process.env.ADMIN_NAME || "").trim();
const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const phone = String(process.env.ADMIN_PHONE || "").trim();
const password = String(process.env.ADMIN_PASSWORD || "");

if (name.length < 2 || !email.includes("@") || !phone || password.length < 14) {
  throw new Error("ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, and a 14+ character ADMIN_PASSWORD are required.");
}
if (email.endsWith(".example") || password === "SafariSample2026") {
  throw new Error("Refusing sample credentials in production.");
}

function makeHash(text: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(text, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

async function main() {
  const pool = new Pool({ connectionString: dbUrl, connectionTimeoutMillis: 15000 });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const admin = await prisma.user.upsert({
      where: { email },
      update: { name, phone, passwordHash: makeHash(password), role: UserRole.ADMIN, isActive: true, isSample: false },
      create: { name, phone, email, passwordHash: makeHash(password), role: UserRole.ADMIN, isActive: true, isSample: false },
      select: { id: true, name: true, email: true, role: true, isSample: true },
    });
    console.log("[create-admin] Created/updated real admin account:", admin);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
