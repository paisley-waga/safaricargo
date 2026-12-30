import { NextRequest, NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { DocumentType } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasBlobStorage, MAX_UPLOAD_BYTES } from "@/lib/storage";

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!hasBlobStorage()) {
    return NextResponse.json({ error: "Direct Blob storage is not configured on this server." }, { status: 400 });
  }

  const body = (await req.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid upload payload." }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Unauthorized");

        let parsed: { shipmentId?: string; docType?: string } = {};
        try {
          parsed = clientPayload ? JSON.parse(clientPayload) : {};
        } catch {
          throw new Error("Invalid upload metadata.");
        }

        const shipmentId = String(parsed.shipmentId || "");
        const docType = String(parsed.docType || "") as DocumentType;

        if (!pathname.startsWith(`safaricargo-docs/${shipmentId}/`)) {
          throw new Error("Invalid blob path prefix.");
        }
        if (!shipmentId || !Object.values(DocumentType).includes(docType)) {
          throw new Error("Shipment and document type are required.");
        }

        const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
        if (!shipment) throw new Error("Shipment not found.");

        if (user.role === "DRIVER") {
          if (shipment.driverId !== user.id) throw new Error("Forbidden");
          if (docType !== DocumentType.PROOF_OF_DELIVERY) {
            throw new Error("Drivers can only upload proof of delivery.");
          }
        }

        return {
          allowedContentTypes: ["application/pdf", "image/jpeg", "image/png"],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            userId: user.id,
            shipmentId: shipment.id,
            docType,
          }),
        };
      },
      onUploadCompleted: async () => {
        // Intentionally do NOT create the Document row here.
        // The client must call /api/documents/finalize where magic bytes are verified first.
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not authorize upload.";
    const status = msg === "Unauthorized" ? 401 : msg === "Forbidden" ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
