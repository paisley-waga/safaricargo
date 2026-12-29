import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

function getUploadRoot(): string {
  const dir = process.env.UPLOAD_DIR || "./storage/uploads";
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), dir);
}

function hasValidMagicBytes(buf: Buffer, mime: string): boolean {
  if (mime === "application/pdf") {
    return buf.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  return false;
}

export async function savePrivateFile(file: File): Promise<{ storageKey: string; sizeBytes: number }> {
  const ext = ALLOWED_MIME[file.type];
  if (!ext) throw new Error("Only PDF, JPG, and PNG files are allowed.");
  if (file.size <= 0 || file.size > MAX_BYTES) {
    throw new Error("File must be between 1 byte and 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidMagicBytes(buffer, file.type)) {
    throw new Error("File contents do not match its declared PDF, JPG, or PNG format.");
  }

  const root = getUploadRoot();
  await fs.mkdir(root, { recursive: true });
  const storageKey = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(/*turbopackIgnore: true*/ root, storageKey);
  await fs.writeFile(fullPath, buffer);
  return { storageKey, sizeBytes: buffer.length };
}

export async function readPrivateFile(storageKey: string): Promise<Buffer> {
  const safeName = path.basename(storageKey);
  const fullPath = path.join(/*turbopackIgnore: true*/ getUploadRoot(), safeName);
  return fs.readFile(fullPath);
}
