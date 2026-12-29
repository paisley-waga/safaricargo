import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/AdminNav";
import { MonthlyTrendChart } from "@/components/MonthlyTrendChart";
import { formatMoney, formatShortDate, labelEnum } from "@/lib/format";

export const instant = false;

const STATUS_PROGRESS: Record<string, number> = {
  CREATED: 12,
  ASSIGNED: 25,
  PICKED_UP: 40,
  IN_TRANSIT: 58,
  AT_BORDER: 72,
  AWAITING_CLEARANCE: 80,
  CLEARED: 90,
  DELIVERED: 100,
  CANCELLED: 0,
};

async function DashboardContent() {
  const user = await requireRole("ADMIN");
  const shipments = await prisma.shipment.findMany({
    orderBy: [{ isLate: "desc" }, { dueDate: "asc" }],
    include: { driver: { select: { name: true } } },
  });

  const activeJobs = shipments.filter((s) => s.currentStatus !== "DELIVERED" && s.currentStatus !== "CANCELLED");
  const lateJobs = shipments.filter((s) => s.isLate && s.currentStatus !== "DELIVERED" && s.currentStatus !== "CANCELLED");
  const deliveredJobs = shipments.filter((s) => s.currentStatus === "DELIVERED");

  // Sum delivered revenue strictly per currency (never mix currencies)
  const revenueByCurrency = new Map<string, number>();
  for (const job of deliveredJobs) {
    const prev = revenueByCurrency.get(job.currency) ?? 0;
    revenueByCurrency.set(job.currency, prev + Number(job.feeAmount));
  }

  // Build 6-month trend buckets
  const now = new Date();
  const months: { key: string; label: string; total: number; delivered: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-GB", { month: "short" });
    months.push({ key, label, total: 0, delivered: 0 });
  }
  for (const s of shipments) {
    const key = `${s.createdAt.getFullYear()}-${String(s.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const bucket = months.find((m) => m.key === key);
    if (bucket) {
      bucket.total += 1;
      if (s.currentStatus === "DELIVERED") bucket.delivered += 1;
    }
  }
  return (
    <div className="min-h-svh pb-24">
      <AdminNav userName={user.name} />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-navy)]">Dispatch Overview</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Live sample operations summary. Currencies are reported separately and never combined.
          </p>
        </div>

        {/* Job status counters */}
        <section aria-label="Job counts" className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">Pending / Active</p>
            <p className="tabular-digits mt-2 text-3xl font-bold text-[var(--color-navy)]">{activeJobs.length}</p>
          </div>
          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-status-danger)]">Late shipments</p>
            <p className="tabular-digits mt-2 text-3xl font-bold text-[var(--color-status-danger)]">{lateJobs.length}</p>
          </div>
          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-status-ok)]">Delivered</p>
            <p className="tabular-digits mt-2 text-3xl font-bold text-[var(--color-status-ok)]">{deliveredJobs.length}</p>
          </div>
        </section>

        {/* Delivered revenue per currency (never added together) */}
        <section aria-label="Delivered revenue per currency" className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-bold text-[var(--color-navy)]">Delivered revenue by currency (sample)</h2>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
            Includes delivered jobs only. Each currency is totalled on its own.
          </p>
          {revenueByCurrency.size === 0 ? (
            <p className="mt-3 text-sm text-[var(--color-ink-muted)]">No delivered jobs recorded yet.</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from(revenueByCurrency.entries()).map(([curr, total]) => (
                <div key={curr} className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
                  <span className="text-xs font-bold text-[var(--color-steel)]">{curr}</span>
                  <p className="tabular-digits mt-1 text-lg font-bold text-[var(--color-navy)]">
                    {formatMoney(total, curr)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
        {/* Active shipments progress lines */}
        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--color-navy)]">Active shipment progress</h2>
            <Link href="/admin/shipments" className="text-sm font-semibold text-[var(--color-steel)] hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-4">
            {activeJobs.map((job) => {
              const pct = STATUS_PROGRESS[job.currentStatus] ?? 15;
              return (
                <div key={job.id} className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link href={`/admin/shipments/${job.id}`} className="tracking-code text-sm font-bold text-[var(--color-steel)] hover:underline">
                        {job.trackingNumber}
                      </Link>
                      <span className="ml-2 text-sm font-semibold text-[var(--color-ink)]">
                        {job.origin} to {job.destination}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {job.isLate && (
                        <span className="rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] px-2 py-0.5 text-xs font-bold text-[var(--color-status-danger)]">
                          Late
                        </span>
                      )}
                      <span className="text-xs font-bold text-[var(--color-navy)]">{labelEnum(job.currentStatus)}</span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--color-border)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${job.trackingNumber} progress`}>
                    <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-[var(--color-navy)] transition-all duration-300" />
                  </div>
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                    <span>Driver: {job.driver?.name || "Unassigned"}</span>
                    <span className="tabular-digits">Due {formatShortDate(job.dueDate)} · {formatMoney(job.feeAmount.toString(), job.currency)}</span>
                  </div>
                  {job.isLate && job.lateReason && (
                    <p className="mt-2 rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] px-2.5 py-1.5 text-xs text-[var(--color-status-danger)]">
                      <strong>Late:</strong> {job.lateReason} — <strong>Next:</strong> {job.lateNextAction}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <MonthlyTrendChart months={months} />
      </main>
    </div>
  );
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
