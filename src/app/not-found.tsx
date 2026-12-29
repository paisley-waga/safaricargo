import Link from "next/link";
import { PublicShell } from "@/components/PublicShell";

export default function NotFoundPage() {
  return (
    <PublicShell>
      <main id="main-content" className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-8 shadow-[var(--shadow-card)]">
          <p className="tracking-code text-xs font-bold uppercase tracking-widest text-[var(--color-steel)]">
            404 · Page Not Found
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--color-navy)]">We could not find that page</h1>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
            The link may have moved, or the waybill or shipment code is no longer active.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/" className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-5 py-2.5 text-sm font-bold text-[var(--color-navy)]">
              Back to home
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
