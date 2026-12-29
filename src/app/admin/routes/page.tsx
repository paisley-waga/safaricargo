import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { formatDistance } from "@/lib/format";
import { AddRouteForm } from "./AddRouteForm";

export const instant = false;

async function RoutesContent() {
  const user = await requireRole("ADMIN");
  const routes = await prisma.route.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="min-h-svh pb-20">
      <AdminNav userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-[var(--color-navy)]">Preset East African Corridors</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Editable reference corridors (distances to be verified; not live GPS navigation).
        </p>

        <div className="mt-6 space-y-3">
          {routes.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 shadow-[var(--shadow-card)]">
              <div>
                <p className="font-bold text-[var(--color-navy)]">{r.name}</p>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  {r.borderPoint ? `Cross-border post: ${r.borderPoint}` : "Domestic corridor"}
                </p>
              </div>
              <span className="tabular-digits text-sm font-semibold text-[var(--color-ink)]">
                {formatDistance(r.distanceKm)}
              </span>
            </div>
          ))}
        </div>

        <AddRouteForm />
      </main>
    </div>
  );
}

export default function AdminRoutesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading routes...</div>}>
      <RoutesContent />
    </Suspense>
  );
}
