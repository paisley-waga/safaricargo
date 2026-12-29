"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/track", label: "Track shipment" },
  { href: "/contact", label: "Contact" },
];

export function PublicNavLinks() {
  const pathname = usePathname();
  return (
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
  );
}
