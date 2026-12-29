"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { labelEnum } from "@/lib/format";

export function FleetForms({
  drivers,
  trucks,
}: {
  drivers: { id: string; name: string; email: string; phone: string; isActive: boolean }[];
  trucks: { id: string; plateNumber: string; model: string; capacityKg: number; status: string }[];
}) {
  const router = useRouter();
  const [err, setErr] = useState("");

  async function addDriver(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/drivers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd)),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not add driver.");
    e.currentTarget.reset();
    router.refresh();
  }

  async function addTruck(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/trucks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd)),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not add truck.");
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <div className="mt-6 space-y-8">
      {err && <p role="alert" className="rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] p-3 text-sm text-[var(--color-status-danger)]">{err}</p>}

      <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-lg font-bold text-[var(--color-navy)]">Drivers ({drivers.length})</h2>
        <ul className="mt-3 divide-y divide-[var(--color-border)] text-sm">
          {drivers.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div><span className="font-semibold">{d.name}</span> · <span className="text-[var(--color-ink-muted)]">{d.email}</span></div>
              <span className="tabular-digits text-[var(--color-ink-muted)]">{d.phone}</span>
            </li>
          ))}
        </ul>
        <form onSubmit={addDriver} className="mt-4 grid gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-4">
          <input name="name" placeholder="Full name" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          <input name="email" type="email" placeholder="Work email" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          <input name="phone" placeholder="Phone (+254...)" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          <input name="password" type="password" placeholder="Temp password (8+ chars)" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          <button type="submit" className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-2 text-sm font-bold text-[var(--color-navy)] sm:col-span-4 sm:w-fit">Add driver</button>
        </form>
      </section>

      <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-lg font-bold text-[var(--color-navy)]">Trucks ({trucks.length})</h2>
        <ul className="mt-3 divide-y divide-[var(--color-border)] text-sm">
          {trucks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div><span className="tracking-code font-bold">{t.plateNumber}</span> · <span>{t.model}</span></div>
              <span className="tabular-digits text-[var(--color-ink-muted)]">{t.capacityKg.toLocaleString()} kg · {labelEnum(t.status)}</span>
            </li>
          ))}
        </ul>
        <form onSubmit={addTruck} className="mt-4 grid gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-3">
          <input name="plateNumber" placeholder="Plate (e.g. KDN 210A)" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          <input name="model" placeholder="Truck model" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          <input name="capacityKg" type="number" min={100} placeholder="Capacity (kg)" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
          <button type="submit" className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-2 text-sm font-bold text-[var(--color-navy)] sm:col-span-3 sm:w-fit">Add truck</button>
        </form>
      </section>
    </div>
  );
}
