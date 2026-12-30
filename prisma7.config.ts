import dotenv from "dotenv";
import { defineConfig } from "@prisma/prisma7/config";

const envFile = process.env.ENV_FILE || ".env";
dotenv.config({ path: envFile, override: true });

function resolveMigrationUrl(): string {
  if (process.argv.includes("generate")) {
    return process.env.DATABASE_URL || "postgresql://build:build@localhost:5432/build";
  }
  const direct = process.env.DIRECT_URL;
  const pooled = process.env.DATABASE_URL;
  const chosen = direct || pooled;
  if (!chosen) {
    throw new Error(`Missing DIRECT_URL (or DATABASE_URL) in ${envFile}.`);
  }
  const parsed = new URL(chosen);
  const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (!isLocal && !direct) {
    throw new Error("Refusing remote migration without explicit DIRECT_URL (never silently fall back to DATABASE_URL).");
  }
  if (!isLocal && parsed.hostname.includes("-pooler")) {
    throw new Error(`DIRECT_URL must be an unpooled Neon endpoint, got pooled host: ${parsed.hostname}`);
  }
  console.log(`[prisma7] Env file: ${envFile} | Target migration host: ${parsed.hostname} | Database: ${parsed.pathname.replace("/", "")}`);
  return chosen;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: resolveMigrationUrl() },
});
