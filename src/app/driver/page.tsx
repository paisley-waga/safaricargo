import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/SignOutButton";

export const instant = false;

async function DriverContent() {
  const user = await requireRole("DRIVER");
  const myJobs = await prisma.shipment.findMany({
    where: { driverId: user.id },
    orderBy: { dueDate: "asc" },
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
            Driver Job Board (Demo)
          </span>
          <h1 className="mt-1 text-2xl font-bold text-[var(--color-navy)]">{user.name}</h1>
        </div>
        <SignOutButton />
      </header>

      <section className="mt-6 space-y-4">
        <h2 className="text-lg font-bold text-[var(--color-navy)]">
          Your assigned shipments ({myJobs.length})
        </h2>
        {myJobs.map((job) => (
          <article
            key={job.id}
            className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tracking-code text-base font-semibold text-[var(--color-navy)]">
                {job.trackingNumber}
              </span>
              <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-2.5 py-1 text-xs font-bold text-[var(--color-navy)]">
                {job.currentStatus.replaceAll("_", " ")}
              </span>
            </div>
            <p className="mt-2 text-sm text-[var(--color-ink)]">
              {job.origin} to {job.destination} {job.borderPoint ? `(via ${job.borderPoint})` : ""}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}

export default function DriverHomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading assigned jobs...</div>}>
      <DriverContent />
    </Suspense>
  );
}
