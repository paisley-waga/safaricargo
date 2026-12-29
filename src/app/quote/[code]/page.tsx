import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PublicShell } from "@/components/PublicShell";
import { prisma } from "@/lib/prisma";
import { formatMoney, formatShortDate, labelEnum } from "@/lib/format";

async function WaybillContent({ code }: { code: string }) {
  const quote = await prisma.quote.findUnique({ where: { quoteCode: code.toUpperCase() } });
  if (!quote) notFound();

  return (
    <PublicShell>
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] shadow-[var(--shadow-card)]">
          {/* Top Waybill Header */}
          <div className="bg-[var(--color-navy)] px-6 py-5 text-[var(--color-canvas)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-orange)]">
                Sample Freight Waybill Estimate
              </span>
              <span className="tracking-code text-base font-bold">{quote.quoteCode}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold">
              {quote.origin} to {quote.destination}
            </h1>
            {quote.borderPoint && (
              <p className="mt-0.5 text-xs text-[var(--color-canvas)]/80">Border post: {quote.borderPoint}</p>
            )}
          </div>

          {/* Tear-away perforated divider */}
          <div className="relative border-b-2 border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-2 text-center text-xs font-semibold uppercase tracking-widest text-[var(--color-ink-muted)]">
            Customer Copy · Sample Rate Only
          </div>

          <div className="space-y-5 p-6">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-[var(--color-ink-muted)]">Prepared for</dt><dd className="font-bold">{quote.customerName}</dd></div>
              <div><dt className="text-[var(--color-ink-muted)]">Service</dt><dd className="font-bold">{labelEnum(quote.serviceType)}</dd></div>
              <div><dt className="text-[var(--color-ink-muted)]">Cargo & weight</dt><dd className="tabular-digits font-bold">{labelEnum(quote.cargoType)} · {quote.weightKg.toLocaleString()} kg</dd></div>
              <div><dt className="text-[var(--color-ink-muted)]">Valid until (7 days)</dt><dd className="tabular-digits font-bold">{formatShortDate(quote.expiresAt)}</dd></div>
            </dl>

            <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <p className="text-xs font-bold uppercase text-[var(--color-steel)]">Sample Estimate ({quote.currency})</p>
              <p className="tabular-digits mt-1 text-3xl font-bold text-[var(--color-navy)]">
                {formatMoney(quote.estimatedPrice.toString(), quote.currency)}
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                Sample rate for demonstration only. Not a binding tariff.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/thank-you" className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-5 py-2.5 text-sm font-bold text-[var(--color-navy)]">
                Done
              </Link>
              <Link href="/quote" className="rounded-[var(--radius-button)] border border-[var(--color-navy)] px-5 py-2.5 text-sm font-bold text-[var(--color-navy)]">
                New quote
              </Link>
            </div>
          </div>
        </div>
      </main>
    </PublicShell>
  );
}

export default async function QuoteWaybillPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[var(--color-ink-muted)]">Loading waybill...</div>}>
      <WaybillContent code={code} />
    </Suspense>
  );
}
