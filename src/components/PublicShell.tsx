"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Truck } from "@phosphor-icons/react";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/track", label: "Track shipment" },
  { href: "/contact", label: "Contact" },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-svh flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <div className="bg-[var(--color-navy)] px-4 py-1.5 text-center text-xs font-medium text-[var(--color-canvas)]">
        Demo platform for East Africa freight operations. Rates and sample shipments shown are for demonstration only.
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

          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-5">
            {NAV_ITEMS.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`border-b-2 py-1 text-sm font-semibold transition-colors ${
                    active
                      ? "border-[var(--color-orange)] text-[var(--color-navy)]"
                      : "border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-navy)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/quote"
              className="hidden rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-2 text-sm font-bold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-orange-hover)] sm:inline-flex"
            >
              Request a quote
            </Link>
          </nav>
        </div>
      </header>

      <div className="flex-1 pb-20 sm:pb-0">{children}</div>

      {pathname !== "/quote" && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-canvas)] p-3 sm:hidden">
          <Link
            href="/quote"
            className="flex w-full items-center justify-center rounded-[var(--radius-button)] bg-[var(--color-orange)] py-3 text-sm font-bold text-[var(--color-navy)]"
          >
            Request a quote
          </Link>
        </div>
      )}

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
