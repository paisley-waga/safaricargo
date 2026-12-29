export function MonthlyTrendChart({
  months,
}: {
  months: { label: string; total: number; delivered: number }[];
}) {
  const maxVal = Math.max(1, ...months.map((m) => m.total));

  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-navy)]">Monthly shipment trend (last 6 months)</h2>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Sample dispatch volume: total jobs created vs. delivered per month.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[var(--color-navy)]">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--color-steel)]" aria-hidden="true" />
            Total created
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--color-navy)]">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--color-navy)]" aria-hidden="true" />
            Delivered
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-6 items-end gap-3 border-b border-[var(--color-border)] pb-2 pt-4" role="img" aria-label="Bar chart of monthly shipments over the past 6 months">
        {months.map((m) => {
          const totalPct = Math.round((m.total / maxVal) * 100);
          const delivPct = Math.round((m.delivered / maxVal) * 100);
          return (
            <div key={m.label} className="flex flex-col items-center gap-1.5">
              <span className="tabular-digits text-xs font-semibold text-[var(--color-ink-muted)]">
                {m.total}
              </span>
              <div className="flex h-32 w-full max-w-12 items-end justify-center gap-1">
                <div
                  style={{ height: `${Math.max(totalPct, m.total > 0 ? 8 : 2)}%` }}
                  className="w-1/2 rounded-t-xs bg-[var(--color-steel)] transition-all"
                  title={`${m.label}: ${m.total} total`}
                />
                <div
                  style={{ height: `${Math.max(delivPct, m.delivered > 0 ? 8 : 2)}%` }}
                  className="w-1/2 rounded-t-xs bg-[var(--color-navy)] transition-all"
                  title={`${m.label}: ${m.delivered} delivered`}
                />
              </div>
              <span className="text-xs font-semibold text-[var(--color-ink)]">{m.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
