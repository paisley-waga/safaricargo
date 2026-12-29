import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact SafariCargo (Demo) in Nairobi, Kenya.",
};

export default function ContactPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">Contact (Demo)</span>
          <h1 className="mt-1 text-3xl font-bold text-[var(--color-navy)]">Get in touch</h1>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
            SafariCargo is currently a demonstration project based in Nairobi, Kenya.
          </p>
        </div>

        <dl className="space-y-4 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)] text-sm">
          <div>
            <dt className="font-bold text-[var(--color-navy)]">Operating base</dt>
            <dd className="mt-0.5 text-[var(--color-ink)]">Nairobi, Kenya</dd>
          </div>
          <div>
            <dt className="font-bold text-[var(--color-navy)]">Email (placeholder)</dt>
            <dd className="mt-0.5 text-[var(--color-ink)]">hello@safaricargo.example</dd>
          </div>
          <div>
            <dt className="font-bold text-[var(--color-navy)]">Street address</dt>
            <dd className="mt-0.5 text-[var(--color-ink-muted)]">To be added</dd>
          </div>
          <div>
            <dt className="font-bold text-[var(--color-navy)]">Telephone</dt>
            <dd className="mt-0.5 text-[var(--color-ink-muted)]">To be added</dd>
          </div>
        </dl>
      </main>
    </PublicShell>
  );
}
