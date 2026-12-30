import dotenv from "dotenv";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

const envFile = process.env.ENV_FILE || ".env.production.local";
dotenv.config({ path: envFile, override: true });

const dbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!dbUrl) throw new Error(`Missing DIRECT_URL or DATABASE_URL in ${envFile}`);

const parsed = new URL(dbUrl);
console.log(`[prod-bootstrap] Env file: ${envFile} | Target host (HTTPS 443): ${parsed.hostname} | Database: ${parsed.pathname.replace("/", "")}`);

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

function splitSqlStatements(sqlText: string): string[] {
  return sqlText
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.replace(/--.*$/gm, "").trim())
    .filter(Boolean);
}

async function main() {
  const sql = neon(dbUrl);

  const migrationDirs = fs
    .readdirSync("prisma/migrations")
    .filter((d) => fs.statSync(path.join("prisma/migrations", d)).isDirectory())
    .sort();

  for (const dir of migrationDirs) {
    const filePath = path.join("prisma/migrations", dir, "migration.sql");
    if (!fs.existsSync(filePath)) continue;
    const rawSql = fs.readFileSync(filePath, "utf8");
    const statements = splitSqlStatements(rawSql);
    console.log(`[prod-bootstrap] Applying migration ${dir} (${statements.length} statements)...`);
    for (const stmt of statements) {
      await sql.query(stmt);
    }
  }

  const adminId = "adm_" + crypto.randomBytes(10).toString("hex");
  const passwordHash = makeHash(password);

  const rows = await sql`
    INSERT INTO "User" ("id", "name", "email", "phone", "passwordHash", "role", "isActive", "isSample", "createdAt", "updatedAt")
    VALUES (${adminId}, ${name}, ${email}, ${phone}, ${passwordHash}, 'ADMIN', true, false, NOW(), NOW())
    ON CONFLICT ("email") DO UPDATE
      SET "name" = EXCLUDED."name",
          "phone" = EXCLUDED."phone",
          "passwordHash" = EXCLUDED."passwordHash",
          "role" = 'ADMIN',
          "isActive" = true,
          "isSample" = false,
          "updatedAt" = NOW()
    RETURNING "id", "name", "email", "role", "isSample";
  `;

  console.log("[prod-bootstrap] PASS: Production schema applied and real admin account ready:", rows[0]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
