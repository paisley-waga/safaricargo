import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { NewShipmentForm } from "./NewShipmentForm";

export const instant = false;

async function NewShipmentContainer() {
  const user = await requireRole("ADMIN");
  const [routes, drivers, trucks] = await Promise.all([
    prisma.route.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { role: "DRIVER", isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.truck.findMany({ orderBy: { plateNumber: "asc" }, select: { id: true, plateNumber: true, model: true } }),
  ]);

  return (
    <div className="min-h-svh pb-16">
      <AdminNav userName={user.name} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-bold text-[var(--color-navy)]">Create new shipment</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Generates an unguessable tracking number and logs the initial status entry.
        </p>
        <NewShipmentForm routes={routes} drivers={drivers} trucks={trucks} />
      </main>
    </div>
  );
}

export default function NewShipmentPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading form...</div>}>
      <NewShipmentContainer />
    </Suspense>
  );
}
