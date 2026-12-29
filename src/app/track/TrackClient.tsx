"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";
import { formatDateTimeEAT, formatShortDate, labelEnum } from "@/lib/format";

type PublicShipment = {
  trackingNumber: string;
  origin: string;
  destination: string;
  borderPoint: string | null;
  currentStatus: string;
  isLate: boolean;
  dueDate: string;
  history: { id: string; status: string; note: string | null; createdAt: string }[];
};

export function TrackClient() {
  const searchParams = useSearchParams();
  const initialParam = (searchParams.get("code") || "").trim().toUpperCase();
  const [code, setCode] = useState(initialParam);
  const [submittedCode, setSubmittedCode] = useState(initialParam);
  const [shipment, setShipment] = useState<PublicShipment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(initialParam));

  useEffect(() => {
    if (!submittedCode) return;
    let cancelled = false;
    fetch(`/api/public/track?code=${encodeURIComponent(submittedCode)}`)
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        setLoading(false);
        if (!ok) {
          setShipment(null);
          setError(data.error || "Shipment not found.");
        } else {
          setError("");
          setShipment(data.shipment);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setShipment(null);
        setError("Network error. Try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [submittedCode]);

  function triggerLookup(raw: string) {
    const clean = raw.trim().toUpperCase();
    if (!clean) return;
    setCode(clean);
    setError("");
    setLoading(true);
    setSubmittedCode(clean);
  }

  return (
    <div className="mt-6 space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          triggerLookup(code);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <label htmlFor="trackCode" className="sr-only">Tracking number</label>
        <input
          id="trackCode"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="SC-2026-8K4M9P"
          required
          className="tracking-code flex-1 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-3 text-base uppercase"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[#F97316] px-6 py-3 text-base font-bold text-[#0B1F3A] hover:bg-[#EA580C]"
        >
          <MagnifyingGlass size={18} weight="bold" aria-hidden="true" />
          <span>{loading ? "Checking..." : "Track"}</span>
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
        <span>Sample codes:</span>
        {["SC-2026-8K4M9P", "SC-2026-3N7W2X", "SC-2026-9R5T6H"].map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => triggerLookup(sample)}
            className="tracking-code rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 font-semibold text-[var(--color-steel)] hover:underline"
          >
            {sample}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-input)] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3.5 text-sm text-[var(--color-status-danger)]">
          <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {shipment && (
        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-4">
            <div>
              <span className="tracking-code text-lg font-bold text-[var(--color-navy)]">{shipment.trackingNumber}</span>
              <p className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
                {shipment.origin} to {shipment.destination} {shipment.borderPoint ? `(via ${shipment.borderPoint})` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {shipment.isLate && (
                <span className="rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] px-2.5 py-1 text-xs font-bold text-[var(--color-status-danger)]">
                  Late
                </span>
              )}
              <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-3 py-1 text-xs font-bold text-[var(--color-navy)]">
                {labelEnum(shipment.currentStatus)}
              </span>
            </div>
          </div>

          <p className="tabular-digits mt-3 text-xs text-[var(--color-ink-muted)]">
            Scheduled due date: {formatShortDate(shipment.dueDate)} · Sample tracking data
          </p>

          <ol className="mt-5 space-y-4 border-l-2 border-[var(--color-steel)] pl-4 text-sm">
            {shipment.history.map((h) => (
              <li key={h.id}>
                <p className="font-bold text-[var(--color-navy)]">{labelEnum(h.status)}</p>
                {h.note && <p className="text-[var(--color-ink)]">{h.note}</p>}
                <p className="text-xs text-[var(--color-ink-muted)]">{formatDateTimeEAT(h.createdAt)}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
