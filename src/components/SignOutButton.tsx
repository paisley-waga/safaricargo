"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SignOut } from "@phosphor-icons/react";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={busy}
      className="inline-flex items-center gap-2 rounded-[var(--radius-button)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-surface)] disabled:opacity-60"
    >
      <SignOut size={18} weight="bold" aria-hidden="true" />
      <span>{busy ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
