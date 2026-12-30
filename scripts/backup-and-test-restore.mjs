import { execFileSync } from "node:child_process";
import fs from "node:fs";
import dotenv from "dotenv";

dotenv.config({ path: ".env", override: true });

const srcUrl = new URL(process.env.DATABASE_URL);
srcUrl.searchParams.delete("schema");

if (srcUrl.hostname !== "localhost" && srcUrl.hostname !== "127.0.0.1") {
  throw new Error("Run local restore drill against local source DB only.");
}

const adminUrl = new URL(srcUrl.toString());
adminUrl.pathname = "/postgres";

const restoreDbName = "safaricargo_restore_test";
const restoreUrl = new URL(srcUrl.toString());
restoreUrl.pathname = `/${restoreDbName}`;

const dumpFile = `/tmp/safaricargo_backup_${Date.now()}.dump`;

try {
  console.log(`[backup] Taking custom-format pg_dump from ${srcUrl.pathname.slice(1)}...`);
  execFileSync("pg_dump", ["-Fc", "-f", dumpFile, srcUrl.toString()], { stdio: "pipe" });

  console.log(`[backup] Creating separate empty database ${restoreDbName}...`);
  execFileSync("psql", [adminUrl.toString(), "-v", "ON_ERROR_STOP=1", "-c", `DROP DATABASE IF EXISTS ${restoreDbName};`], { stdio: "pipe" });
  execFileSync("psql", [adminUrl.toString(), "-v", "ON_ERROR_STOP=1", "-c", `CREATE DATABASE ${restoreDbName};`], { stdio: "pipe" });

  console.log(`[backup] Restoring dump into empty database ${restoreDbName}...`);
  execFileSync("pg_restore", ["--no-owner", "--no-privileges", "-d", restoreUrl.toString(), dumpFile], { stdio: "pipe" });

  const countQuery = `SELECT (SELECT count(*) FROM "User") AS users, (SELECT count(*) FROM "Shipment") AS shipments, (SELECT count(*) FROM "Route") AS routes;`;
  const srcCounts = execFileSync("psql", [srcUrl.toString(), "-t", "-A", "-c", countQuery], { encoding: "utf8" }).trim();
  const dstCounts = execFileSync("psql", [restoreUrl.toString(), "-t", "-A", "-c", countQuery], { encoding: "utf8" }).trim();

  console.log(`[run] Source counts (users|shipments|routes): ${srcCounts}`);
  console.log(`[run] Restored empty-DB counts (users|shipments|routes): ${dstCounts}`);
  if (srcCounts !== dstCounts || !srcCounts) {
    throw new Error("Restore verification mismatch!");
  }
  console.log("[run] PASS: Backup restored cleanly into separate empty database with identical row counts.");
} finally {
  execFileSync("psql", [adminUrl.toString(), "-c", `DROP DATABASE IF EXISTS ${restoreDbName};`], { stdio: "pipe" });
  if (fs.existsSync(dumpFile)) fs.unlinkSync(dumpFile);
}
