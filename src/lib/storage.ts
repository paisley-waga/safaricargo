import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { del, get } from "@vercel/blob";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_UPLOAD_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

export function hasBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim().length > 0);
}

function getLocalUploadRoot(): string {
  const dir = process.env.UPLOAD_DIR || "./storage/uploads";
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), dir);
}

export function detectValidMimeFromMagicBytes(buf: Buffer): "application/pdf" | "image/jpeg" | "image/png" | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  return null;
}

export async function saveLocalPrivateFile(file: File): Promise<{ storageKey: string; sizeBytes: number; verifiedMime: string }> {
  if (process.env.VERCEL && !hasBlobStorage()) {
    throw new Error("BLOB_READ_WRITE_TOKEN is required in cloud environments.");
  }
  const ext = ALLOWED_UPLOAD_MIME[file.type];
  if (!ext) throw new Error("Only PDF, JPG, and PNG files are allowed.");
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File must be between 1 byte and 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectValidMimeFromMagicBytes(buffer);
  if (!detected || detected !== file.type) {
    throw new Error("File contents do not match its declared PDF, JPG, or PNG format.");
  }

  const root = getLocalUploadRoot();
  await fs.mkdir(root, { recursive: true });
  const storageKey = `local/${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(/*turbopackIgnore: true*/ root, path.basename(storageKey));
  await fs.writeFile(fullPath, buffer);
  return { storageKey, sizeBytes: buffer.length, verifiedMime: detected };
}

export async function verifyAndFinalizePrivateBlob(
  pathname: string
): Promise<{ sizeBytes: number; verifiedMime: "application/pdf" | "image/jpeg" | "image/png" }> {
  if (!pathname.startsWith("safaricargo-docs/")) {
    throw new Error("Invalid storage pathname.");
  }
  const blobResult = await get(pathname, { access: "private" });
  if (!blobResult || !blobResult.stream) {
    throw new Error("Uploaded file not found in private storage.");
  }

  const arrayBuf = await new Response(blobResult.stream).arrayBuffer();
  const buffer = Buffer.from(arrayBuf);

  if (buffer.length <= 0 || buffer.length > MAX_UPLOAD_BYTES) {
    await del(pathname).catch(() => {});
    throw new Error("File must be between 1 byte and 5 MB.");
  }

  const detected = detectValidMimeFromMagicBytes(buffer);
  if (!detected) {
    await del(pathname).catch(() => {});
    throw new Error("File contents do not match a valid PDF, JPG, or PNG file. Invalid upload deleted.");
  }

  return { sizeBytes: buffer.length, verifiedMime: detected };
}

export async function readPrivateFile(storageKey: string): Promise<Buffer> {
  if (storageKey.startsWith("safaricargo-docs/")) {
    const blobResult = await get(storageKey, { access: "private" });
    if (!blobResult || !blobResult.stream) {
      throw new Error("Stored blob missing.");
    }
    const arrayBuf = await new Response(blobResult.stream).arrayBuffer();
    return Buffer.from(arrayBuf);
  }
  const safeName = path.basename(storageKey);
  const fullPath = path.join(/*turbopackIgnore: true*/ getLocalUploadRoot(), safeName);
  return fs.readFile(fullPath);
}
