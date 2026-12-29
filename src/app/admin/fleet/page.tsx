import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { FleetForms } from "./FleetForms";

export const instant = false;

async function FleetContent() {
  const user = await requireRole("ADMIN");
  const [drivers, trucks] = await Promise.all([
    prisma.user.findMany({ where: { role: "DRIVER" }, orderBy: { createdAt: "desc" } }),
    prisma.truck.findMany({ orderBy: { plateNumber: "asc" } }),
  ]);

  return (
    <div className="min-h-svh pb-20">
      <AdminNav userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-[var(--color-navy)]">Drivers & Trucks</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Sample fleet records for dispatch assignment.</p>
        <FleetForms drivers={drivers} trucks={trucks} />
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
