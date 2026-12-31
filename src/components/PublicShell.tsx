import { Suspense } from "react";
import Link from "next/link";
import { Truck } from "@phosphor-icons/react/dist/ssr";
import { PublicNavLinks } from "./PublicNavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <div className="border-b border-[var(--color-border)] bg-[var(--color-banner-bg)] px-4 py-1.5 text-center text-xs font-medium text-[var(--color-banner-text)]">
        Demo platform for East Africa freight operations. Reference rates and corridor estimates shown are for demonstration only.
      </div>

      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <Link href="/" className="inline-flex items-center gap-2 text-lg font-bold text-[var(--color-navy)]">
            <Truck size={24} weight="bold" className="text-[var(--color-orange)]" aria-hidden="true" />
            <span>SafariCargo</span>
            <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-2 py-0.5 text-xs font-bold text-[var(--color-steel)]">
              Demo
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Suspense fallback={<div className="h-8 w-64" />}>
              <PublicNavLinks />
            </Suspense>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="flex-1 pb-20 sm:pb-0">{children}</div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-canvas)] p-3 sm:hidden">
        <Link
          href="/quote"
          className="flex w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-orange)] py-3 text-sm font-bold text-[#0B1F3A]"
        >
          Request a quote
        </Link>
      </div>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-10 text-sm text-[var(--color-ink-muted)]">
        <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3">
          <div>
            <p className="font-bold text-[var(--color-navy)]">SafariCargo (Demo)</p>
            <p className="mt-1">Nairobi, Kenya · Street address and phone: To be added.</p>
            <p className="mt-1">Email: hello@safaricargo.example</p>
          </div>
          <div>
            <p className="font-bold text-[var(--color-navy)]">Quick links</p>
            <ul className="mt-1.5 space-y-1">
              <li><Link href="/services" className="hover:underline">Services and cargo</Link></li>
              <li><Link href="/quote" className="hover:underline">Request a quote</Link></li>
              <li><Link href="/track" className="hover:underline">Track a shipment</Link></li>
              <li><Link href="/login" className="hover:underline">Staff and driver sign in</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-[var(--color-navy)]">Policies</p>
            <ul className="mt-1.5 space-y-1">
              <li><Link href="/privacy" className="hover:underline">Privacy policy</Link></li>
              <li><Link href="/terms" className="hover:underline">Terms of service</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
