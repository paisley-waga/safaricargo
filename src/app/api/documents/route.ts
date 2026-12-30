import { NextRequest, NextResponse } from "next/server";
import { DocumentType } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasBlobStorage, saveLocalPrivateFile } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (hasBlobStorage()) {
    return NextResponse.json(
      { error: "Use direct Blob upload (/api/documents/upload + /api/documents/finalize) when Blob storage is active." },
      { status: 400 }
    );
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) return NextResponse.json({ error: "Invalid form data." }, { status: 400 });

  const shipmentId = String(formData.get("shipmentId") || "");
  const docType = String(formData.get("docType") || "") as DocumentType;
  const file = formData.get("file");

  if (!shipmentId || !Object.values(DocumentType).includes(docType)) {
    return NextResponse.json({ error: "Shipment and document type are required." }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Select a file to upload." }, { status: 400 });
  }

  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!shipment) return NextResponse.json({ error: "Shipment not found." }, { status: 404 });

  if (user.role === "DRIVER") {
    if (shipment.driverId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (docType !== DocumentType.PROOF_OF_DELIVERY) {
      return NextResponse.json({ error: "Drivers can only upload proof of delivery." }, { status: 403 });
    }
  }

  try {
    const saved = await saveLocalPrivateFile(file);
    const doc = await prisma.document.create({
      data: {
        shipmentId: shipment.id,
        docType,
        storageKey: saved.storageKey,
        originalFilename: file.name.slice(0, 180),
        mimeType: saved.verifiedMime,
        sizeBytes: saved.sizeBytes,
        uploadedByUserId: user.id,
      },
    });
    return NextResponse.json({ ok: true, document: doc }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
