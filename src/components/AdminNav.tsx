"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "@phosphor-icons/react";
import { SignOutButton } from "./SignOutButton";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/shipments", label: "Shipments" },
  { href: "/admin/fleet", label: "Drivers & Trucks" },
  { href: "/admin/routes", label: "Preset Routes" },
];

export function AdminNav({ userName }: { userName: string }) {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-lg font-bold tracking-tight text-[var(--color-navy)]">
              SafariCargo <span className="text-xs font-semibold text-[var(--color-steel)]">(Demo)</span>
            </Link>
            <nav aria-label="Admin sections" className="flex flex-wrap items-center gap-4">
              {LINKS.map((item) => {
                const active =
                  item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`border-b-2 py-1.5 text-sm font-semibold transition-colors ${
                      active
                        ? "border-[var(--color-orange)] text-[var(--color-navy)]"
                        : "border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-navy)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="hidden text-xs font-medium text-[var(--color-ink-muted)] sm:inline">
              {userName}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>

      {pathname !== "/admin/shipments/new" && (
        <Link
          href="/admin/shipments/new"
          className="fixed right-5 bottom-5 z-30 inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-3 text-sm font-bold text-[#0B1F3A] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--color-orange-hover)]"
        >
          <Plus size={18} weight="bold" aria-hidden="true" />
          <span>Add job</span>
        </Link>
      )}
    </>
  );
}
