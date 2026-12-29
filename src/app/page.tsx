import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "@phosphor-icons/react/dist/ssr";
import { PublicShell } from "@/components/PublicShell";
import { prisma } from "@/lib/prisma";
import { formatDistance } from "@/lib/format";

async function PresetRoutesSection() {
  const routes = await prisma.route.findMany({ orderBy: { name: "asc" } });

  return (
    <section aria-labelledby="routes-heading" className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
            Regional Corridors · Demo
          </span>
          <h2 id="routes-heading" className="mt-1 text-2xl font-bold text-[var(--color-navy)]">
            Preset freight routes
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Standard East African road corridors served by SafariCargo (Demo). Distances are reference estimates.
          </p>
        </div>
        <Link href="/services" className="text-sm font-bold text-[var(--color-steel)] hover:underline">
          View services and supported cargo
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {routes.map((r) => (
          <article
            key={r.id}
            className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-start justify-between gap-2">
              <MapPin size={20} weight="bold" className="mt-0.5 shrink-0 text-[var(--color-steel)]" aria-hidden="true" />
              <span className="tabular-digits text-xs font-bold text-[var(--color-ink-muted)]">
                {formatDistance(r.distanceKm)}
              </span>
            </div>
            <h3 className="mt-3 text-base font-bold text-[var(--color-navy)]">{r.name}</h3>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
              Border post: {r.borderPoint || "Domestic"}
            </p>
            <div className="mt-4">
              <Link href="/quote" className="text-xs font-bold text-[var(--color-steel)] hover:underline">
                Get sample quote for this route
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <PublicShell>
      {/* Full-width Hero: stacked on mobile, full-bleed photo with truck on right & dark gradient on left on desktop */}
      <section className="relative overflow-hidden border-b border-[var(--color-border)] bg-[#090E1A]">
        <div className="md:absolute md:inset-0">
          <img
            src="/hero.jpg"
            alt="Commercial cargo truck driving along an East African highway corridor"
            className="h-56 w-full object-cover object-right sm:h-72 md:h-full"
          />
          <div
            aria-hidden="true"
            className="hidden md:block md:absolute md:inset-0 md:bg-gradient-to-r md:from-[#090E1A]/95 md:via-[#090E1A]/80 md:to-[#090E1A]/15"
          />
        </div>

        <div className="relative mx-auto flex max-w-6xl flex-col justify-center px-4 py-8 md:min-h-[76svh] md:py-16">
          <div className="max-w-xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-input)] border border-white/15 bg-[#0B1F3A]/90 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <span>East Africa Road Freight</span>
              <span className="rounded-[4px] bg-[#F97316] px-1.5 py-0.5 text-[10px] font-bold text-[#0B1F3A]">
                Demo
              </span>
            </div>

            <h1 className="text-3xl font-bold leading-tight text-white sm:text-5xl">
              Goods delivered across East Africa
            </h1>

            <p className="text-base leading-relaxed text-slate-200 sm:text-lg">
              Full truckload, less-than-truckload, and cross-border customs document support across Kenya, Uganda, Tanzania, Rwanda, Burundi, and South Sudan.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[#F97316] px-6 py-3.5 text-base font-bold text-[#0B1F3A] transition-colors hover:bg-[#EA580C]"
              >
                <span>Request a quote</span>
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href="/track"
                className="inline-flex items-center text-base font-bold text-white underline decoration-[#F97316] decoration-2 underline-offset-4 hover:text-[#F97316]"
              >
                Track a shipment
              </Link>
            </div>

            <p className="pt-2 text-xs text-slate-300">
              Illustrative freight photo — demo site, not our fleet.
            </p>
          </div>
        </div>
      </section>

      <main id="main-content">
        <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[var(--color-ink-muted)]">Loading preset routes...</div>}>
          <PresetRoutesSection />
        </Suspense>
      </main>
    </PublicShell>
  );
}
