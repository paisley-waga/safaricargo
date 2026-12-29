import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { FleetForms } from "./FleetForms";

export const instant = false;

async function FleetContent() {
  const user = await requireRole("ADMIN");
  const [drivers, trucks] = await Promise.all([
    prisma.user.findMany({
      where: { role: "DRIVER" },
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        _count: { select: { assignedShipments: true } },
      },
    }),
    prisma.truck.findMany({
      orderBy: { plateNumber: "asc" },
      select: {
        id: true,
        plateNumber: true,
        model: true,
        capacityKg: true,
        status: true,
        _count: { select: { shipments: true } },
      },
    }),
  ]);

  return (
    <div className="min-h-svh pb-20">
      <AdminNav userName={user.name} />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-[var(--color-navy)]">Drivers & Trucks</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Manage fleet records. Deactivated drivers and out-of-service trucks keep all past shipment history.
        </p>
        <FleetForms
          drivers={drivers.map((d) => ({
            id: d.id,
            name: d.name,
            email: d.email,
            phone: d.phone,
            isActive: d.isActive,
            jobCount: d._count.assignedShipments,
          }))}
          trucks={trucks.map((t) => ({
            id: t.id,
            plateNumber: t.plateNumber,
            model: t.model,
            capacityKg: t.capacityKg,
            status: t.status,
            jobCount: t._count.shipments,
          }))}
        />
      </main>
    </div>
  );
}

export default function AdminFleetPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading fleet...</div>}>
      <FleetContent />
    </Suspense>
  );
}
