import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/SignOutButton";

export const instant = false;

async function AdminContent() {
  const user = await requireRole("ADMIN");
  const shipmentCount = await prisma.shipment.count();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
            Admin Dispatch Portal (Demo)
          </span>
          <h1 className="mt-1 text-2xl font-bold text-[var(--color-navy)]">Welcome, {user.name}</h1>
        </div>
        <SignOutButton />
      </header>

      <section className="mt-6 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)]">
        <p className="text-base text-[var(--color-ink)]">
          Role verified: <strong>{user.role}</strong>. Total sample shipments in system:{" "}
          <strong className="tabular-digits">{shipmentCount}</strong>.
        </p>
      </section>
    </main>
  );
}

export default function AdminHomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading admin portal...</div>}>
      <AdminContent />
    </Suspense>
  );
}
