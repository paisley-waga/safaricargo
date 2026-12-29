import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of use for the SafariCargo (Demo) East Africa road freight platform.",
};

export default function TermsPage() {
  return (
    <PublicShell>
      <main id="main-content" className="mx-auto max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed text-[var(--color-ink)]">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
            Demonstration Terms · Nairobi, Kenya
          </span>
          <h1 className="mt-1 text-3xl font-bold text-[var(--color-navy)]">Terms of Service</h1>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-bold text-[var(--color-navy)]">1. Demonstration scope</h2>
          <p>
            SafariCargo (Demo) is a prototype platform showcasing road-freight dispatch, public tracking, and sample waybill quotes across East Africa. All sample shipments, rates, and schedules are for demonstration only.
          </p>

          <h2 className="pt-3 text-base font-bold text-[var(--color-navy)]">2. Sample quotes & supported cargo</h2>
          <p>
            Online quote estimates are generated in KES, expire after 7 days, and do not constitute a binding transport contract. Version 1 covers general dry goods, construction materials, and non-refrigerated agricultural produce only. Hazardous goods and cold-chain cargo are excluded.
          </p>

          <h2 className="pt-3 text-base font-bold text-[var(--color-navy)]">3. Customs document assistance</h2>
          <p>
            Cross-border support is limited to document preparation assistance. Shippers remain responsible for accurate cargo declarations and statutory duties at East African border posts.
          </p>
        </section>
      </main>
    </PublicShell>
  );
}
