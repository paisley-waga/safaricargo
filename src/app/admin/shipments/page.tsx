import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { formatMoney, formatShortDate, labelEnum } from "@/lib/format";

export const instant = false;

async function ShipmentsList() {
  const user = await requireRole("ADMIN");
  const shipments = await prisma.shipment.findMany({
    orderBy: [{ isLate: "desc" }, { createdAt: "desc" }],
    include: {
      driver: { select: { name: true } },
      truck: { select: { plateNumber: true } },
    },
  });

  return (
    <div className="min-h-svh pb-24">
      <AdminNav userName={user.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-navy)]">Shipments</h1>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Sample dispatch jobs across East African corridors.
            </p>
          </div>
          <Link
            href="/admin/shipments/new"
            className="inline-flex items-center rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-2.5 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-orange-hover)]"
          >
            New shipment
          </Link>
        </div>

        {/* Desktop Table */}
        <div className="mt-6 hidden overflow-x-auto rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] shadow-[var(--shadow-card)] md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-bold uppercase text-[var(--color-ink-muted)]">
              <tr>
                <th className="px-4 py-3">Tracking</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Corridor</th>
                <th className="px-4 py-3">Driver / Truck</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Fee</th>
                <th className="px-4 py-3">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {shipments.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--color-surface)]/60">
                  <td className="px-4 py-3.5">
                    <Link href={`/admin/shipments/${s.id}`} className="tracking-code font-semibold text-[var(--color-steel)] hover:underline">
                      {s.trackingNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-[var(--color-ink)]">{s.customerName}</td>
                  <td className="px-4 py-3.5 text-[var(--color-ink-muted)]">
                    {s.origin} to {s.destination} {s.borderPoint ? `(${s.borderPoint})` : ""}
                  </td>
                  <td className="px-4 py-3.5 text-[var(--color-ink-muted)]">
                    {s.driver?.name || "Unassigned"} {s.truck ? `· ${s.truck.plateNumber}` : ""}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-2.5 py-1 text-xs font-bold text-[var(--color-navy)]">
                        {labelEnum(s.currentStatus)}
                      </span>
                      {s.isLate && (
                        <span className="rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] px-2 py-1 text-xs font-bold text-[var(--color-status-danger)]">
                          Late
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="tabular-digits px-4 py-3.5 text-right font-semibold text-[var(--color-ink)]">
                    {formatMoney(s.feeAmount.toString(), s.currency)}
                  </td>
                  <td className="tabular-digits px-4 py-3.5 text-[var(--color-ink-muted)]">
                    {formatShortDate(s.dueDate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="mt-6 space-y-3 md:hidden">
          {shipments.map((s) => (
            <Link
              key={s.id}
              href={`/admin/shipments/${s.id}`}
              className="block rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="tracking-code text-sm font-bold text-[var(--color-steel)]">{s.trackingNumber}</span>
                <div className="flex items-center gap-1.5">
                  {s.isLate && (
                    <span className="rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] px-2 py-0.5 text-xs font-bold text-[var(--color-status-danger)]">
                      Late
                    </span>
                  )}
                  <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-2 py-0.5 text-xs font-bold text-[var(--color-navy)]">
                    {labelEnum(s.currentStatus)}
                  </span>
                </div>
              </div>
              <p className="mt-2 font-semibold text-[var(--color-ink)]">{s.customerName}</p>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                {s.origin} to {s.destination} · {formatMoney(s.feeAmount.toString(), s.currency)}
              </p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

export default function AdminShipmentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading shipments...</div>}>
      <ShipmentsList />
    </Suspense>
  );
}
