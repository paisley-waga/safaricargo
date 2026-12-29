import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicShell } from "@/components/PublicShell";
import { TrackClient } from "./TrackClient";

export const metadata: Metadata = {
  title: "Track a Shipment",
  description: "Track a SafariCargo demo shipment using its unguessable tracking number.",
};

export default function TrackPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
          Public Shipment Tracking (Demo)
        </span>
        <h1 className="mt-1 text-3xl font-bold text-[var(--color-navy)]">Track a shipment</h1>
        <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
          Enter your tracking code (for example <span className="tracking-code font-semibold">SC-2026-8K4M9P</span>). No personal customer or driver details are displayed publicly.
        </p>
        <Suspense fallback={<div className="mt-6 text-sm text-[var(--color-ink-muted)]">Loading tracker...</div>}>
          <TrackClient />
        </Suspense>
      </main>
    </PublicShell>
  );
}
