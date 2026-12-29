"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AddRouteForm() {
  const router = useRouter();
  const [err, setErr] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/routes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd)),
    });
    const data = await res.json();
    if (!res.ok) return setErr(data.error || "Could not add route.");
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
      <h2 className="text-base font-bold text-[var(--color-navy)]">Add preset route</h2>
      {err && <p role="alert" className="mt-2 text-sm text-[var(--color-status-danger)]">{err}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-4">
        <input name="origin" placeholder="Origin (e.g. Nairobi)" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        <input name="borderPoint" placeholder="Border post (optional)" className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        <input name="destination" placeholder="Destination (e.g. Kisumu)" required className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        <input name="distanceKm" type="number" min={1} placeholder="Distance km (optional)" className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
      </div>
      <button type="submit" className="mt-3 rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-2 text-sm font-bold text-[var(--color-navy)]">
        Save route
      </button>
    </form>
  );
}
