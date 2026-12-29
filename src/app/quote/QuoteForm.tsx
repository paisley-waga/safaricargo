"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WarningCircle } from "@phosphor-icons/react";

type RouteOption = { id: string; name: string; origin: string; borderPoint: string | null; destination: string };

export function QuoteForm({ routes }: { routes: RouteOption[] }) {
  const router = useRouter();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [routeId, setRouteId] = useState(routes[0]?.id || "");
  const [origin, setOrigin] = useState(routes[0]?.origin || "Mombasa");
  const [destination, setDestination] = useState(routes[0]?.destination || "Kampala");
  const [borderPoint, setBorderPoint] = useState(routes[0]?.borderPoint || "Malaba");
  const [serviceType, setServiceType] = useState("FULL_TRUCKLOAD");
  const [cargoType, setCargoType] = useState("GENERAL_DRY_GOODS");
  const [weightKg, setWeightKg] = useState("12000");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function handleRouteChange(id: string) {
    setRouteId(id);
    const r = routes.find((x) => x.id === id);
    if (!r) return;
    setOrigin(r.origin);
    setDestination(r.destination);
    setBorderPoint(r.borderPoint || "");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/public/quotes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName, customerPhone, customerEmail, routeId,
        origin, destination, borderPoint, serviceType, cargoType,
        weightKg: Number(weightKg), consent,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error || "Could not create quote.");
    router.push(`/quote/${data.quoteCode}`);
  }
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-6 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)]">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-input)] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3 text-sm text-[var(--color-status-danger)]">
          <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="qRoute" className="block text-sm font-semibold">Preset corridor</label>
          <select id="qRoute" value={routeId} onChange={(e) => handleRouteChange(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2.5 text-sm">
            {routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            <option value="">Custom origin and destination</option>
          </select>
        </div>
        <div>
          <label htmlFor="qOrigin" className="block text-sm font-semibold">Origin city</label>
          <input id="qOrigin" required value={origin} onChange={(e) => setOrigin(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="qDest" className="block text-sm font-semibold">Destination city</label>
          <input id="qDest" required value={destination} onChange={(e) => setDestination(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="qService" className="block text-sm font-semibold">Service type</label>
          <select id="qService" value={serviceType} onChange={(e) => setServiceType(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
            <option value="FULL_TRUCKLOAD">Full Truckload (FTL)</option>
            <option value="LESS_THAN_TRUCKLOAD">Less-Than-Truckload (LTL)</option>
            <option value="CROSS_BORDER_CUSTOMS">Cross-border customs support (documents only)</option>
          </select>
        </div>
        <div>
          <label htmlFor="qCargo" className="block text-sm font-semibold">Cargo category</label>
          <select id="qCargo" value={cargoType} onChange={(e) => setCargoType(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
            <option value="GENERAL_DRY_GOODS">General dry goods</option>
            <option value="CONSTRUCTION_MATERIALS">Construction materials</option>
            <option value="AGRICULTURAL_PRODUCE">Agricultural produce (non-refrigerated)</option>
          </select>
        </div>
        <div>
          <label htmlFor="qWeight" className="block text-sm font-semibold">Estimated weight (kg)</label>
          <input id="qWeight" type="number" min={50} max={40000} required value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="qBorder" className="block text-sm font-semibold">Border post (if cross-border)</label>
          <input id="qBorder" value={borderPoint} onChange={(e) => setBorderPoint(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
      </div>

      <div className="grid gap-4 border-t border-[var(--color-border)] pt-4 sm:grid-cols-3">
        <div>
          <label htmlFor="qName" className="block text-sm font-semibold">Your name or company</label>
          <input id="qName" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="qPhone" className="block text-sm font-semibold">Phone (e.g. 07... or +254...)</label>
          <input id="qPhone" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="qEmail" className="block text-sm font-semibold">Email (optional)</label>
          <input id="qEmail" type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
      </div>

      <label className="flex items-start gap-2.5 text-sm text-[var(--color-ink)]">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        <span>I consent to SafariCargo storing these contact and cargo details solely to prepare this sample quote, per the Privacy Policy.</span>
      </label>

      <button type="submit" disabled={busy} className="w-full rounded-[var(--radius-button)] bg-[var(--color-orange)] px-5 py-3 text-base font-bold text-[var(--color-navy)] hover:bg-[var(--color-orange-hover)] sm:w-auto">
        {busy ? "Generating waybill..." : "Generate sample quote"}
      </button>
    </form>
  );
}
