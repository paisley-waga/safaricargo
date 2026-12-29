import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicShell } from "@/components/PublicShell";
import { prisma } from "@/lib/prisma";
import { QuoteForm } from "./QuoteForm";

export const metadata: Metadata = {
  title: "Request a Quote",
  description: "Generate a 7-day sample freight quote in KES across East African corridors.",
};

async function QuoteFormLoader() {
  const routes = await prisma.route.findMany({ orderBy: { name: "asc" } });
  return <QuoteForm routes={routes} />;
}

export default function QuotePage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
          Sample Rate Estimator · Valid 7 Days
        </span>
        <h1 className="mt-1 text-3xl font-bold text-[var(--color-navy)]">Request a freight quote</h1>
        <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
          All generated prices are sample estimates in KES for demonstration only.
        </p>
        <Suspense fallback={<div className="mt-6 text-sm text-[var(--color-ink-muted)]">Loading corridors...</div>}>
          <QuoteFormLoader />
        </Suspense>
      </main>
    </PublicShell>
  );
}
