import crypto from "node:crypto";

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, originalHex] = parts;
  const originalBuf = Buffer.from(originalHex, "hex");
  const derivedBuf = crypto.scryptSync(plain, salt, 64);
  if (originalBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(originalBuf, derivedBuf);
}
