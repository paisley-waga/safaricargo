"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WarningCircle } from "@phosphor-icons/react";

type RouteOption = { id: string; name: string; origin: string; borderPoint: string | null; destination: string };
type DriverOption = { id: string; name: string };
type TruckOption = { id: string; plateNumber: string; model: string };

export function NewShipmentForm({
  routes,
  drivers,
  trucks,
}: {
  routes: RouteOption[];
  drivers: DriverOption[];
  trucks: TruckOption[];
}) {
  const router = useRouter();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [cargoType, setCargoType] = useState("GENERAL_DRY_GOODS");
  const [weightKg, setWeightKg] = useState("10000");
  const [origin, setOrigin] = useState("Mombasa");
  const [destination, setDestination] = useState("Kampala");
  const [country, setCountry] = useState("Uganda");
  const [borderPoint, setBorderPoint] = useState("Malaba");
  const [driverId, setDriverId] = useState("");
  const [truckId, setTruckId] = useState("");
  const [feeAmount, setFeeAmount] = useState("150000");
  const [currency, setCurrency] = useState("KES");
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function applyPreset(routeId: string) {
    const found = routes.find((r) => r.id === routeId);
    if (!found) return;
    setOrigin(found.origin);
    setDestination(found.destination);
    setBorderPoint(found.borderPoint || "");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const res = await fetch("/api/admin/shipments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName, customerPhone, cargoType, weightKg: Number(weightKg),
        origin, destination, country, borderPoint, driverId, truckId,
        feeAmount: Number(feeAmount), currency, dueDate,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create shipment.");
      setSaving(false);
      return;
    }
    router.push(`/admin/shipments/${data.shipment.id}`);
    router.refresh();
  }
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-6 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)]">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-input)] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3 text-sm text-[var(--color-status-danger)]">
          <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <fieldset className="space-y-4">
        <legend className="text-base font-bold text-[var(--color-navy)]">1. Customer</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cName" className="block text-sm font-semibold">Customer or company</label>
            <input id="cName" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="cPhone" className="block text-sm font-semibold">Phone (e.g. 0712... or +254...)</label>
            <input id="cPhone" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-[var(--color-border)] pt-4">
        <legend className="text-base font-bold text-[var(--color-navy)]">2. Route & Cargo</legend>
        <div>
          <label htmlFor="preset" className="block text-sm font-semibold">Fill from preset corridor (optional)</label>
          <select id="preset" onChange={(e) => applyPreset(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
            <option value="">Choose a preset route...</option>
            {routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="origin" className="block text-sm font-semibold">Origin city</label>
            <input id="origin" required value={origin} onChange={(e) => setOrigin(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="dest" className="block text-sm font-semibold">Destination city</label>
            <input id="dest" required value={destination} onChange={(e) => setDestination(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="country" className="block text-sm font-semibold">Destination country</label>
            <input id="country" required value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="border" className="block text-sm font-semibold">Border post (leave blank if domestic)</label>
            <input id="border" value={borderPoint} onChange={(e) => setBorderPoint(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
        </div>
      </fieldset>
      <fieldset className="space-y-4 border-t border-[var(--color-border)] pt-4">
        <legend className="text-base font-bold text-[var(--color-navy)]">3. Cargo, Transport & Fee</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cargo" className="block text-sm font-semibold">Cargo type</label>
            <select id="cargo" value={cargoType} onChange={(e) => setCargoType(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              <option value="GENERAL_DRY_GOODS">General dry goods</option>
              <option value="CONSTRUCTION_MATERIALS">Construction materials</option>
              <option value="AGRICULTURAL_PRODUCE">Agricultural produce (non-refrigerated)</option>
            </select>
          </div>
          <div>
            <label htmlFor="weight" className="block text-sm font-semibold">Weight (kg)</label>
            <input id="weight" type="number" min={1} required value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="driver" className="block text-sm font-semibold">Assign driver</label>
            <select id="driver" value={driverId} onChange={(e) => setDriverId(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              <option value="">Unassigned</option>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="truck" className="block text-sm font-semibold">Assign truck</label>
            <select id="truck" value={truckId} onChange={(e) => setTruckId(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              <option value="">Unassigned</option>
              {trucks.map((t) => <option key={t.id} value={t.id}>{t.plateNumber} ({t.model})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="currency" className="block text-sm font-semibold">Currency</label>
            <select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              {["KES", "UGX", "TZS", "RWF", "BIF", "SSP", "USD"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="fee" className="block text-sm font-semibold">Freight fee (sample amount)</label>
            <input id="fee" type="number" min={0} step="0.01" required value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="due" className="block text-sm font-semibold">Due date</label>
            <input id="due" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          </div>
        </div>
      </fieldset>

      <button type="submit" disabled={saving} className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-5 py-2.5 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-orange-hover)] disabled:opacity-60">
        {saving ? "Creating shipment..." : "Create shipment"}
      </button>
    </form>
  );
}
