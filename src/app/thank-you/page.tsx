import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Thank You",
  description: "Your SafariCargo demo quote request has been recorded.",
};

export default function ThankYouPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-2xl px-4 py-14 text-center">
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-8 shadow-[var(--shadow-card)]">
          <h1 className="text-2xl font-bold text-[var(--color-navy)]">Quote request received</h1>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
            Your sample waybill estimate has been generated and remains valid for 7 days.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/quote" className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-5 py-2.5 text-sm font-bold text-[var(--color-navy)]">
              Create another quote
            </Link>
            <Link href="/track" className="rounded-[var(--radius-button)] border border-[var(--color-navy)] px-5 py-2.5 text-sm font-bold text-[var(--color-navy)]">
              Track a shipment
            </Link>
          </div>
        </div>
      </main>
    </PublicShell>
  );
}
