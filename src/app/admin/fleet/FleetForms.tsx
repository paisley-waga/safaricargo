"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WarningCircle } from "@phosphor-icons/react";
import { labelEnum } from "@/lib/format";

type DriverRow = { id: string; name: string; email: string; phone: string; isActive: boolean; jobCount: number };
type TruckRow = { id: string; plateNumber: string; model: string; capacityKg: number; status: string; jobCount: number };

export function FleetForms({ drivers, trucks }: { drivers: DriverRow[]; trucks: TruckRow[] }) {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [editingDriverId, setEditingDriverId] = useState<string | null>(null);
  const [editingTruckId, setEditingTruckId] = useState<string | null>(null);

  async function addDriver(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const name = String(fd.get("driverFullName") || "").trim();
    const email = String(fd.get("driverWorkEmail") || "").trim();
    const phone = String(fd.get("driverPhone") || "").trim();
    const password = String(fd.get("driverTempPass") || "");
    if (!name || !email || !phone || password.length < 8) {
      return setErr("Enter driver name, valid email, East African phone, and an 8+ character password.");
    }
    const res = await fetch("/api/admin/drivers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, password }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not add driver.");
    form.reset();
    router.refresh();
  }

  async function saveDriverEdit(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    setErr("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const res = await fetch(`/api/admin/drivers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: fd.get("name"), phone: fd.get("phone") }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not update driver.");
    setEditingDriverId(null);
    router.refresh();
  }

  async function toggleDriverActive(driver: DriverRow) {
    setErr("");
    const res = await fetch(`/api/admin/drivers/${driver.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !driver.isActive }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not update driver status.");
    router.refresh();
  }

  async function addTruck(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const plateNumber = String(fd.get("plateNumber") || "").trim();
    const model = String(fd.get("model") || "").trim();
    const capacityKg = Number(fd.get("capacityKg"));
    if (!plateNumber || !model || !Number.isFinite(capacityKg) || capacityKg < 100) {
      return setErr("Enter a valid plate number, truck model, and capacity (100 kg minimum).");
    }
    const res = await fetch("/api/admin/trucks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plateNumber, model, capacityKg }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not add truck.");
    form.reset();
    router.refresh();
  }

  async function saveTruckEdit(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    setErr("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const res = await fetch(`/api/admin/trucks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plateNumber: fd.get("plateNumber"), model: fd.get("model"), capacityKg: Number(fd.get("capacityKg")) }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not update truck.");
    setEditingTruckId(null);
    router.refresh();
  }

  async function toggleTruckService(truck: TruckRow) {
    setErr("");
    const deactivate = truck.status !== "MAINTENANCE";
    const res = await fetch(`/api/admin/trucks/${truck.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deactivate }),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not update truck status.");
    router.refresh();
  }
  return (
    <div className="mt-6 space-y-8">
      {err && (
        <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-input)] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3 text-sm text-[var(--color-status-danger)]">
          <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}

      <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-lg font-bold text-[var(--color-navy)]">Drivers ({drivers.length})</h2>
        <ul className="mt-3 divide-y divide-[var(--color-border)] text-sm">
          {drivers.map((d) => (
            <li key={d.id} className="py-3">
              {editingDriverId === d.id ? (
                <form onSubmit={(e) => saveDriverEdit(e, d.id)} className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor={`ed-name-${d.id}`} className="block text-xs font-bold">Full name</label>
                    <input id={`ed-name-${d.id}`} name="name" defaultValue={d.name} required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor={`ed-phone-${d.id}`} className="block text-xs font-bold">Phone (+254...)</label>
                    <input id={`ed-phone-${d.id}`} name="phone" defaultValue={d.phone} required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
                  </div>
                  <div className="flex items-end gap-2">
                    <button type="submit" className="rounded-[var(--radius-button)] bg-[#F97316] px-4 py-2 text-xs font-bold text-[#0B1F3A] hover:bg-[#EA580C]">Save</button>
                    <button type="button" onClick={() => setEditingDriverId(null)} className="rounded-[var(--radius-button)] border border-[var(--color-border)] px-3 py-2 text-xs font-semibold">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold">{d.name}</span> · <span className="text-[var(--color-ink-muted)]">{d.email}</span>
                    <span className="ml-2 text-xs text-[var(--color-ink-muted)]">({d.phone} · {d.jobCount} jobs)</span>
                    {!d.isActive && (
                      <span className="ml-2 rounded-[6px] bg-[var(--color-status-danger-bg)] px-2 py-0.5 text-xs font-bold text-[var(--color-status-danger)]">Deactivated</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setEditingDriverId(d.id)} className="rounded-[var(--radius-button)] bg-[#F97316] px-3 py-1.5 text-xs font-bold text-[#0B1F3A] hover:bg-[#EA580C]">Edit</button>
                    <button type="button" onClick={() => toggleDriverActive(d)} className="rounded-[var(--radius-button)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--color-navy)]">
                      {d.isActive ? "Deactivate" : "Reactivate"}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        <form onSubmit={addDriver} autoComplete="off" className="mt-4 grid gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="drvFullName" className="block text-xs font-bold">Driver full name</label>
            <input id="drvFullName" name="driverFullName" autoComplete="off" placeholder="e.g. Peter Otieno" required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="drvWorkEmail" className="block text-xs font-bold">Work email</label>
            <input id="drvWorkEmail" name="driverWorkEmail" type="email" autoComplete="off" placeholder="driver3@safaricargo.example" required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="drvPhone" className="block text-xs font-bold">Mobile phone</label>
            <input id="drvPhone" name="driverPhone" autoComplete="off" placeholder="+254712345678" required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="drvTempPass" className="block text-xs font-bold">Temporary password (8+ chars)</label>
            <input id="drvTempPass" name="driverTempPass" type="password" minLength={8} autoComplete="new-password" placeholder="Min 8 characters" required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="rounded-[var(--radius-button)] border-2 border-[var(--color-navy)] bg-transparent px-4 py-2 text-sm font-bold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-surface)] sm:col-span-2 lg:col-span-4 lg:w-fit">
            Add driver
          </button>
        </form>
      </section>
      <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-lg font-bold text-[var(--color-navy)]">Trucks ({trucks.length})</h2>
        <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
          Truck status updates automatically between Available and In Use based on active assigned shipments.
        </p>
        <ul className="mt-3 divide-y divide-[var(--color-border)] text-sm">
          {trucks.map((t) => (
            <li key={t.id} className="py-3">
              {editingTruckId === t.id ? (
                <form onSubmit={(e) => saveTruckEdit(e, t.id)} className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label htmlFor={`et-plate-${t.id}`} className="block text-xs font-bold">Plate number</label>
                    <input id={`et-plate-${t.id}`} name="plateNumber" defaultValue={t.plateNumber} required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor={`et-model-${t.id}`} className="block text-xs font-bold">Model</label>
                    <input id={`et-model-${t.id}`} name="model" defaultValue={t.model} required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor={`et-cap-${t.id}`} className="block text-xs font-bold">Capacity (kg)</label>
                    <input id={`et-cap-${t.id}`} name="capacityKg" type="number" min={100} defaultValue={t.capacityKg} required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
                  </div>
                  <div className="flex items-end gap-2">
                    <button type="submit" className="rounded-[var(--radius-button)] bg-[#F97316] px-4 py-2 text-xs font-bold text-[#0B1F3A] hover:bg-[#EA580C]">Save</button>
                    <button type="button" onClick={() => setEditingTruckId(null)} className="rounded-[var(--radius-button)] border border-[var(--color-border)] px-3 py-2 text-xs font-semibold">Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="tracking-code font-bold">{t.plateNumber}</span> · <span>{t.model}</span>
                    <span className="ml-2 tabular-digits text-xs text-[var(--color-ink-muted)]">({t.capacityKg.toLocaleString()} kg · {t.jobCount} jobs)</span>
                    <span className={`ml-2 rounded-[6px] px-2 py-0.5 text-xs font-bold ${t.status === "MAINTENANCE" ? "bg-[var(--color-status-danger-bg)] text-[var(--color-status-danger)]" : t.status === "IN_TRANSIT" ? "bg-[var(--color-status-warn-bg)] text-[var(--color-status-warn)]" : "bg-[var(--color-status-ok-bg)] text-[var(--color-status-ok)]"}`}>
                      {t.status === "MAINTENANCE" ? "Deactivated" : labelEnum(t.status)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setEditingTruckId(t.id)} className="rounded-[var(--radius-button)] bg-[#F97316] px-3 py-1.5 text-xs font-bold text-[#0B1F3A] hover:bg-[#EA580C]">Edit</button>
                    <button type="button" onClick={() => toggleTruckService(t)} className="rounded-[var(--radius-button)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--color-navy)]">
                      {t.status === "MAINTENANCE" ? "Reactivate" : "Deactivate"}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        <form onSubmit={addTruck} autoComplete="off" className="mt-4 grid gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-3">
          <div>
            <label htmlFor="trkPlate" className="block text-xs font-bold">Plate number</label>
            <input id="trkPlate" name="plateNumber" autoComplete="off" placeholder="e.g. KDN 210A" required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="trkModel" className="block text-xs font-bold">Truck model</label>
            <input id="trkModel" name="model" autoComplete="off" placeholder="e.g. Isuzu FVZ 18T" required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="trkCap" className="block text-xs font-bold">Payload capacity (kg)</label>
            <input id="trkCap" name="capacityKg" type="number" min={100} max={60000} placeholder="e.g. 18000" required className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="rounded-[var(--radius-button)] border-2 border-[var(--color-navy)] bg-transparent px-4 py-2 text-sm font-bold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-surface)] sm:col-span-3 sm:w-fit">
            Add truck
          </button>
        </form>
      </section>
    </div>
  );
}
