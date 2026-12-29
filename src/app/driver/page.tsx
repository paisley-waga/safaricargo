import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/SignOutButton";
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
    origin: j.origin,
    destination: j.destination,
    borderPoint: j.borderPoint,
    cargoType: j.cargoType,
    weightKg: j.weightKg,
    dueDate: j.dueDate.toISOString(),
    currentStatus: j.currentStatus,
    isLate: j.isLate,
    lateReason: j.lateReason,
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

  return (
    <div className="min-h-svh pb-20">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
              Driver Portal (Demo)
            </span>
            <h1 className="text-lg font-bold text-[var(--color-navy)]">{user.name}</h1>
          </div>
          <SignOutButton />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <DriverJobBoard initialJobs={serialized} />
      </main>
    </div>
  );
}

export default function DriverHomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading assigned jobs...</div>}>
      <DriverContent />
    </Suspense>
  );
}
