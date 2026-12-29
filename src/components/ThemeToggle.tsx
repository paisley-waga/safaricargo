"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@phosphor-icons/react";

const STORAGE_KEY = "safaricargo_theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "light" || current === "dark") setTheme(current);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-ink)] transition-colors hover:border-[var(--color-steel)]"
    >
      {theme === "dark" ? (
        <>
          <Sun size={15} weight="bold" className="text-[var(--color-orange)]" aria-hidden="true" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon size={15} weight="bold" className="text-[var(--color-steel)]" aria-hidden="true" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
}
