"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[safaricargo-ui-error]", error.digest || "unhandled");
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-xl font-bold text-[var(--color-navy)]">Something went wrong</h1>
      <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
        An unexpected error occurred while loading this page. No personal data was exposed.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-5 min-h-11 rounded-[8px] bg-[#F97316] px-5 py-2.5 text-sm font-bold text-[#0B1F3A]"
      >
        Try again
      </button>
    </div>
  );
}
