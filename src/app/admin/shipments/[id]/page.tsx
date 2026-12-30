import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { formatDateTimeEAT, formatMoney, formatShortDate, labelEnum } from "@/lib/format";
import { ShipmentControls } from "./ShipmentControls";
import { hasBlobStorage } from "@/lib/storage";

export const instant = false;

async function ShipmentDetailContent({ id }: { id: string }) {
  const user = await requireRole("ADMIN");
  const [shipment, drivers, trucks] = await Promise.all([
    prisma.shipment.findUnique({
      where: { id },
      include: {
        driver: { select: { id: true, name: true } },
        truck: { select: { id: true, plateNumber: true, model: true } },
        history: { orderBy: { createdAt: "desc" }, include: { changedBy: { select: { name: true } } } },
        documents: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.user.findMany({ where: { role: "DRIVER", isActive: true }, select: { id: true, name: true } }),
    prisma.truck.findMany({ select: { id: true, plateNumber: true, model: true } }),
  ]);

  if (!shipment) notFound();

  return (
    <div className="min-h-svh pb-20">
      <AdminNav userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link href="/admin/shipments" className="text-sm font-semibold text-[var(--color-steel)] hover:underline">
          Back to shipments
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="tracking-code text-xl font-bold text-[var(--color-navy)]">{shipment.trackingNumber}</span>
            <h1 className="mt-1 text-2xl font-bold text-[var(--color-ink)]">{shipment.customerName}</h1>
          </div>
          <div className="flex items-center gap-2">
            {shipment.isLate && (
              <span className="rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] px-3 py-1 text-sm font-bold text-[var(--color-status-danger)]">
                Late
              </span>
            )}
            <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-3 py-1 text-sm font-bold text-[var(--color-navy)]">
              {labelEnum(shipment.currentStatus)}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-bold text-[var(--color-navy)]">Job summary</h2>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-[var(--color-ink-muted)]">Corridor</dt><dd className="font-semibold">{shipment.origin} to {shipment.destination} ({shipment.country})</dd></div>
                <div><dt className="text-[var(--color-ink-muted)]">Border post</dt><dd className="font-semibold">{shipment.borderPoint || "Domestic (no border)"}</dd></div>
                <div><dt className="text-[var(--color-ink-muted)]">Cargo & weight</dt><dd className="font-semibold">{labelEnum(shipment.cargoType)} · {shipment.weightKg.toLocaleString()} kg</dd></div>
                <div><dt className="text-[var(--color-ink-muted)]">Fee & due date</dt><dd className="tabular-digits font-semibold">{formatMoney(shipment.feeAmount.toString(), shipment.currency)} · Due {formatShortDate(shipment.dueDate)}</dd></div>
                <div><dt className="text-[var(--color-ink-muted)]">Customer phone</dt><dd className="tabular-digits font-semibold">{shipment.customerPhone}</dd></div>
                <div><dt className="text-[var(--color-ink-muted)]">Assigned</dt><dd className="font-semibold">{shipment.driver?.name || "Unassigned"} {shipment.truck ? `· ${shipment.truck.plateNumber}` : ""}</dd></div>
              </dl>
            </section>

            <ShipmentControls useDirectBlob={hasBlobStorage()}
              shipment={{
                id: shipment.id,
                currentStatus: shipment.currentStatus,
                borderPoint: shipment.borderPoint,
                driverId: shipment.driverId || "",
                truckId: shipment.truckId || "",
                isLate: shipment.isLate,
                lateReason: shipment.lateReason || "",
                lateNextAction: shipment.lateNextAction || "",
              }}
              drivers={drivers}
              trucks={trucks}
              documents={shipment.documents.map((d) => ({ id: d.id, docType: d.docType, originalFilename: d.originalFilename }))}
            />
          </div>

          <aside className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-bold text-[var(--color-navy)]">Status history</h2>
            <ol className="mt-4 space-y-4 border-l-2 border-[var(--color-steel)] pl-4">
              {shipment.history.map((item) => (
                <li key={item.id} className="text-sm">
                  <p className="font-bold text-[var(--color-navy)]">{labelEnum(item.status)}</p>
                  {item.note && <p className="mt-0.5 text-[var(--color-ink)]">{item.note}</p>}
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    {formatDateTimeEAT(item.createdAt)} · {item.changedBy?.name || "System"}
                  </p>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default async function AdminShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading shipment...</div>}>
      <ShipmentDetailContent id={id} />
    </Suspense>
  );
}
