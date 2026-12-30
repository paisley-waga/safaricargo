"use client";

import { upload } from "@vercel/blob/client";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DIMENSION = 1600;

export async function compressPhoneImageIfNeeded(file: File): Promise<File> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") {
    return file;
  }
  if (file.size <= 900 * 1024) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width >= height) {
          height = Math.round((height * MAX_DIMENSION) / width);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width * MAX_DIMENSION) / height);
          height = MAX_DIMENSION;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(file);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) return resolve(file);
          const cleanName = file.name.replace(/\.(png|jpe?g)$/i, "") + ".jpg";
          resolve(new File([blob], cleanName, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function uploadShipmentDocument(params: {
  file: File;
  shipmentId: string;
  docType: "INVOICE" | "CUSTOMS" | "PROOF_OF_DELIVERY";
  useDirectBlob: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const prepared = await compressPhoneImageIfNeeded(params.file);
  if (prepared.size <= 0 || prepared.size > MAX_BYTES) {
    return { ok: false, error: "File must be between 1 byte and 5 MB after compression." };
  }

  if (params.useDirectBlob) {
    try {
      const safeName = prepared.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
      const pathname = `safaricargo-docs/${params.shipmentId}/${safeName}`;
      const blob = await upload(pathname, prepared, {
        access: "private",
        handleUploadUrl: "/api/documents/upload",
        clientPayload: JSON.stringify({
          shipmentId: params.shipmentId,
          docType: params.docType,
        }),
      });

      const finRes = await fetch("/api/documents/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipmentId: params.shipmentId,
          docType: params.docType,
          pathname: blob.pathname,
          originalFilename: prepared.name,
        }),
      });
      const finData = await finRes.json().catch(() => ({}));
      if (!finRes.ok) {
        return { ok: false, error: finData.error || "Server rejected uploaded file." };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Direct upload failed." };
    }
  }

  const fd = new FormData();
  fd.set("shipmentId", params.shipmentId);
  fd.set("docType", params.docType);
  fd.set("file", prepared);

  const res = await fetch("/api/documents", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error || "Upload failed." };
  }
  return { ok: true };
}
