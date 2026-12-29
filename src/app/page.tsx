import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { PublicShell } from "@/components/PublicShell";
import { prisma } from "@/lib/prisma";
import { formatDateTimeEAT, formatDistance, labelEnum } from "@/lib/format";

const HERO_IMAGE_URL =
  "https://unsplash.com";

async function HomeDynamicSections() {
  const [routes, demoShipment] = await Promise.all([
    prisma.route.findMany({ orderBy: { name: "asc" } }),
    prisma.shipment.findUnique({
      where: { trackingNumber: "SC-2026-8K4M9P" },
      select: {
        trackingNumber: true,
        origin: true,
        destination: true,
        borderPoint: true,
        currentStatus: true,
        history: { orderBy: { createdAt: "desc" }, take: 3, select: { id: true, status: true, note: true, createdAt: true } },
      },
    }),
  ]);
  return (
    <>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-12">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
              Product Demo · Sample Shipment Data
            </span>
            <h2 className="text-2xl font-bold text-[var(--color-navy)]">See how customers track a shipment</h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Every job receives an unguessable tracking number. Public tracking displays corridor checkpoints and timestamped status updates without exposing customer phone numbers, driver identities, or pricing.
            </p>
            <div className="pt-2">
              <Link href="/track?code=SC-2026-8K4M9P" className="text-sm font-bold text-[var(--color-steel)] hover:underline">
                Try live sample code SC-2026-8K4M9P
              </Link>
            </div>
          </div>

          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div>
                <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Sample tracking number</p>
                <p className="tracking-code text-lg font-bold text-[var(--color-navy)]">{demoShipment?.trackingNumber || "SC-2026-8K4M9P"}</p>
              </div>
              <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-3 py-1 text-xs font-bold text-[var(--color-navy)]">
                {demoShipment ? labelEnum(demoShipment.currentStatus) : "At Border"}
              </span>
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
              {demoShipment ? `${demoShipment.origin} to ${demoShipment.destination} (via ${demoShipment.borderPoint})` : "Mombasa to Kampala (via Malaba)"}
            </p>
            <ol className="mt-4 space-y-3 border-l-2 border-[var(--color-steel)] pl-4 text-sm">
              {(demoShipment?.history || []).map((h) => (
                <li key={h.id}>
                  <p className="font-bold text-[var(--color-navy)]">{labelEnum(h.status)}</p>
                  {h.note && <p className="text-[var(--color-ink-muted)]">{h.note}</p>}
                  <p className="text-xs text-[var(--color-ink-muted)]">{formatDateTimeEAT(h.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-[var(--color-navy)]">Regional freight corridors</h2>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Reference transit routes across East Africa (distances to be verified; not live GPS directions).
            </p>
          </div>
          <Link href="/services" className="text-sm font-bold text-[var(--color-steel)] hover:underline">View services and cargo rules</Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {routes.map((r) => (
            <article key={r.id} className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between gap-2">
                <MapPin size={20} weight="bold" className="mt-0.5 shrink-0 text-[var(--color-steel)]" aria-hidden="true" />
                <span className="tabular-digits text-xs font-bold text-[var(--color-ink-muted)]">{formatDistance(r.distanceKm)}</span>
              </div>
              <h3 className="mt-3 text-base font-bold text-[var(--color-navy)]">{r.name}</h3>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Border post: {r.borderPoint || "Domestic"}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
export default function HomePage() {
  return (
    <PublicShell>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-canvas)]">
        <div className="mx-auto grid min-h-[80svh] max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <span className="inline-block rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
              East Africa Road Freight · Demo Site
            </span>
            <h1 className="text-3xl font-bold leading-tight text-[var(--color-navy)] sm:text-5xl">
              Goods delivered across East Africa
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[var(--color-ink-muted)] sm:text-lg">
              Full truckload, less-than-truckload, and cross-border customs document support connecting Kenya, Uganda, Tanzania, Rwanda, Burundi, and South Sudan.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-orange)] px-6 py-3.5 text-base font-bold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-orange-hover)]"
              >
                <span>Request a quote</span>
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href="/track"
                className="inline-flex items-center rounded-[var(--radius-button)] border border-[var(--color-navy)] bg-[var(--color-canvas)] px-5 py-3.5 text-base font-bold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-surface)]"
              >
                Track a shipment
              </Link>
            </div>
          </div>

          <figure className="lg:col-span-6">
            <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
              <img
                src="https://unsplash.com"
                alt="Commercial freight truck hauling cargo along an East African highway"
                className="h-72 w-full object-cover sm:h-96"
              />
            </div>
            <figcaption className="mt-2 text-xs text-[var(--color-ink-muted)]">
              Illustrative licensed freight photo (Unsplash candidate HhlApcVri0g) — demo site, not our fleet.
            </figcaption>
          </figure>
        </div>
      </section>

      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[var(--color-ink-muted)]">Loading sample corridors and live tracking preview...</div>}>
        <HomeDynamicSections />
      </Suspense>

      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-navy)] p-6 text-[var(--color-canvas)]">
          <div className="flex items-start gap-3">
            <ShieldCheck size={24} weight="bold" className="mt-0.5 shrink-0 text-[var(--color-orange)]" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold">Need a sample freight estimate?</h3>
              <p className="mt-0.5 text-sm text-[var(--color-canvas)]/80">
                Generate a 7-day sample waybill quote in KES with no login required.
              </p>
            </div>
          </div>
          <Link href="/quote" className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-5 py-2.5 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-orange-hover)]">
            Request a quote
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
