import { NextRequest, NextResponse } from "next/server";
import { DocumentType } from "@prisma/client";
import { del } from "@vercel/blob";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasBlobStorage, verifyAndFinalizePrivateBlob } from "@/lib/storage";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!hasBlobStorage()) {
    return NextResponse.json({ error: "Blob storage not enabled." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const shipmentId = String(body?.shipmentId || "");
  const docType = String(body?.docType || "") as DocumentType;
  const pathname = String(body?.pathname || "");
  const originalFilename = String(body?.originalFilename || "upload").slice(0, 180);

  if (!shipmentId || !pathname || !Object.values(DocumentType).includes(docType)) {
    return NextResponse.json({ error: "Missing upload details." }, { status: 400 });
  }

  if (!pathname.startsWith(`safaricargo-docs/${shipmentId}/`)) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }

  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!shipment) {
    await del(pathname).catch(() => {});
    return NextResponse.json({ error: "Shipment not found." }, { status: 404 });
  }

  if (user.role === "DRIVER") {
    if (shipment.driverId !== user.id || docType !== DocumentType.PROOF_OF_DELIVERY) {
      await del(pathname).catch(() => {});
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  try {
    const verified = await verifyAndFinalizePrivateBlob(pathname);
    const doc = await prisma.document.create({
      data: {
        shipmentId: shipment.id,
        docType,
        storageKey: pathname,
        originalFilename,
        mimeType: verified.verifiedMime,
        sizeBytes: verified.sizeBytes,
        uploadedByUserId: user.id,
      },
    });
    return NextResponse.json({ ok: true, document: doc }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "File verification failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
