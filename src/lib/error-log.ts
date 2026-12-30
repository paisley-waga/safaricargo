export function scrubPii(input: string): string {
  return input
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "postgresql://[REDACTED]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]")
    .replace(/\+?\d[\d\s-]{7,15}\d/g, "[REDACTED_PHONE]")
    .replace(/(sc_session|Bearer)\s*[=:]?\s*[A-Za-z0-9._-]+/gi, "$1=[REDACTED]");
}

export function reportSafeError(context: string, err: unknown, meta?: Record<string, string | number | boolean>) {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const rawStack = err instanceof Error && err.stack ? err.stack.split("\n").slice(0, 4).join(" | ") : "";
  const safeMeta: Record<string, string | number | boolean> = {};
  if (meta) {
    for (const [k, v] of Object.entries(meta)) {
      safeMeta[k] = typeof v === "string" ? scrubPii(v) : v;
    }
  }
  console.error(
    JSON.stringify({
      level: "error",
      service: "safaricargo",
      context,
      message: scrubPii(rawMessage),
      stack: scrubPii(rawStack),
      meta: safeMeta,
      timestamp: new Date().toISOString(),
    })
  );
}
