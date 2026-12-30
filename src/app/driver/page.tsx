import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getValidNextDriverStatuses } from "@/lib/validation";
import { hasBlobStorage } from "@/lib/storage";
import { DriverJobBoard } from "./DriverJobBoard";

export const instant = false;

async function DriverContent() {
  const user = await requireRole("DRIVER");
  const jobs = await prisma.shipment.findMany({
    where: { driverId: user.id },
    orderBy: [{ isLate: "desc" }, { dueDate: "asc" }],
    include: {
      truck: { select: { plateNumber: true, model: true } },
      history: { orderBy: { createdAt: "desc" }, take: 8 },
      documents: { where: { docType: "PROOF_OF_DELIVERY" }, orderBy: { createdAt: "desc" } },
    },
  });

  const serialized = jobs.map((j) => ({
    id: j.id,
    trackingNumber: j.trackingNumber,
    customerName: j.customerName,
    customerPhone: j.customerPhone,
    origin: j.origin,
    destination: j.destination,
    borderPoint: j.borderPoint,
    cargoType: j.cargoType,
    weightKg: j.weightKg,
    dueDate: j.dueDate.toISOString(),
    currentStatus: j.currentStatus,
    validNextStatuses: getValidNextDriverStatuses(j.currentStatus, j.borderPoint),
    isLate: j.isLate,
    lateReason: j.lateReason,
    lateNextAction: j.lateNextAction,
    truckPlate: j.truck?.plateNumber || null,
    history: j.history.map((h) => ({
      id: h.id,
      status: h.status,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
    pods: j.documents.map((d) => ({
      id: d.id,
      originalFilename: d.originalFilename,
    })),
  }));

  return <DriverJobBoard driverName={user.name} initialJobs={serialized} useDirectBlob={hasBlobStorage()} />;
}

export default function DriverHomePage() {
  return (
    <Suspense fallback={<div className="min-h-svh bg-[#F4F6F9] p-4 text-sm text-[#4B5563]">Loading driver jobs...</div>}>
      <DriverContent />
    </Suspense>
  );
}
