import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Services & Cargo Scope",
  description: "Full truckload, less-than-truckload, customs document assistance, and shipment tracking across East Africa.",
};

const SERVICES = [
  {
    title: "Full Truckload (FTL)",
    detail: "Dedicated vehicle capacity from origin warehouse to destination depot across East African corridors.",
  },
  {
    title: "Less-Than-Truckload (LTL)",
    detail: "Consolidated pallet and parcel freight sharing scheduled regional departures.",
  },
  {
    title: "Cross-Border Customs Support",
    detail: "Document assistance only for commercial invoices, packing lists, and border manifest preparation.",
  },
  {
    title: "Shipment Tracking & Proof of Delivery",
    detail: "Checkpoint status updates and signed proof of delivery uploaded upon arrival.",
  },
];

export default function ServicesPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">Services (Demo)</span>
          <h1 className="mt-1 text-3xl font-bold text-[var(--color-navy)]">Freight services and supported cargo</h1>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {SERVICES.map((s) => (
            <section key={s.title} className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
              <h2 className="text-lg font-bold text-[var(--color-navy)]">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">{s.detail}</p>
            </section>
          ))}
        </div>

        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
          <h2 className="text-lg font-bold text-[var(--color-navy)]">Supported cargo categories (Version 1)</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[var(--color-ink)]">
            <li><strong>General dry goods:</strong> packaged retail stock, textiles, and non-perishable commercial items.</li>
            <li><strong>Construction materials:</strong> bagged cement, steel, timber, tiles, and hardware supplies.</li>
            <li><strong>Agricultural produce (non-refrigerated):</strong> bagged grains, pulses, coffee, tea, and dry staples.</li>
          </ul>
          <p className="mt-4 text-xs font-semibold text-[var(--color-ink-muted)]">
            Notice: Hazardous materials and temperature-controlled cold-chain cargo are not handled in version one.
          </p>
        </section>

        <Link href="/quote" className="inline-flex rounded-[var(--radius-button)] bg-[var(--color-orange)] px-5 py-3 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-orange-hover)]">
          Request a quote
        </Link>
      </main>
    </PublicShell>
  );
}
