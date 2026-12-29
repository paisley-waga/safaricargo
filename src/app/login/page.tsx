"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LockSimple, WarningCircle } from "@phosphor-icons/react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="mb-6">
          <Link href="/" className="text-sm font-semibold text-[var(--color-steel)] hover:underline">
            Back to SafariCargo (Demo)
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-[var(--color-navy)]">Staff and driver sign in</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Sign in to access dispatch operations or your assigned delivery jobs.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-input)] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3 text-sm text-[var(--color-status-danger)]">
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-[var(--color-ink)]">
              Work email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-semibold text-[var(--color-ink)]">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-base text-[var(--color-ink)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-3 text-base font-bold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-orange-hover)] disabled:opacity-60"
          >
            <LockSimple size={18} weight="bold" aria-hidden="true" />
            <span>{loading ? "Signing in..." : "Sign in"}</span>
          </button>
        </form>

        <details className="mt-6 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 text-sm">
          <summary className="cursor-pointer font-semibold text-[var(--color-navy)]">
            Demo test accounts (sample data)
          </summary>
          <ul className="mt-2.5 space-y-1.5 text-[var(--color-ink-muted)]">
            <li><strong className="text-[var(--color-ink)]">Admin:</strong> admin@safaricargo.example</li>
            <li><strong className="text-[var(--color-ink)]">Driver 1:</strong> driver1@safaricargo.example</li>
            <li><strong className="text-[var(--color-ink)]">Driver 2:</strong> driver2@safaricargo.example</li>
            <li><strong className="text-[var(--color-ink)]">Sample password:</strong> SafariSample2026</li>
          </ul>
        </details>
      </div>
    </main>
  );
}
