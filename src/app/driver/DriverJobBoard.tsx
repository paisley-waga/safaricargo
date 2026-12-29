"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowsClockwise,
  Camera,
  CheckCircle,
  CloudSlash,
  DotsThreeVertical,
  FilePdf,
  Phone,
  SignOut,
  Warning,
  WarningCircle,
} from "@phosphor-icons/react";
import { formatDateTimeEAT, formatShortDate, labelEnum } from "@/lib/format";
import { ThemeToggle } from "@/components/ThemeToggle";

type JobItem = {
  id: string; trackingNumber: string; customerName: string; customerPhone: string;
  origin: string; destination: string; borderPoint: string | null;
  cargoType: string; weightKg: number; dueDate: string; currentStatus: string;
  validNextStatuses: string[]; isLate: boolean; lateReason: string | null;
  lateNextAction: string | null; truckPlate: string | null;
  history: { id: string; status: string; note: string | null; createdAt: string }[];
  pods: { id: string; originalFilename: string }[];
};

type QueuedAction =
  | { kind: "STATUS"; clientEventId: string; shipmentId: string; trackingNumber: string; status: string; note: string; error?: string }
  | { kind: "DELAY"; clientEventId: string; shipmentId: string; trackingNumber: string; lateReason: string; lateNextAction: string; error?: string };

const QUEUE_KEY = "safaricargo_driver_queue_v2";

function makeClientEventId(prefix: string): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${hex}`;
}

function getRouteSteps(borderPoint: string | null): { key: string; label: string }[] {
  if (borderPoint && borderPoint.trim().length > 0) {
    return [
      { key: "PICKED_UP", label: "Picked up" },
      { key: "IN_TRANSIT", label: "In transit" },
      { key: "AT_BORDER", label: "Border" },
      { key: "CLEARED", label: "Cleared" },
      { key: "DELIVERED", label: "Delivered" },
    ];
  }
  return [
    { key: "PICKED_UP", label: "Picked up" },
    { key: "IN_TRANSIT", label: "In transit" },
    { key: "DELIVERED", label: "Delivered" },
  ];
}

function getStepIndex(status: string, steps: { key: string; label: string }[]): number {
  const normalized = status === "AWAITING_CLEARANCE" ? "AT_BORDER" : status;
  return steps.findIndex((s) => s.key === normalized);
}

export function DriverJobBoard({ driverName, initialJobs }: { driverName: string; initialJobs: JobItem[] }) {
  const router = useRouter();
  const [queue, setQueue] = useState<QueuedAction[]>(() => {
    if (typeof window === "undefined") return [];
    try { const s = localStorage.getItem(QUEUE_KEY); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [syncing, setSyncing] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [delayOpenId, setDelayOpenId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [selectedNext, setSelectedNext] = useState<Record<string, string>>({});

  const isOnline = useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb); };
    },
    () => navigator.onLine,
    () => true
  );
  const activeJobs = initialJobs.filter((j) => j.currentStatus !== "DELIVERED" && j.currentStatus !== "CANCELLED");
  const completedJobs = initialJobs.filter((j) => j.currentStatus === "DELIVERED" || j.currentStatus === "CANCELLED");

  const saveQueue = useCallback((next: QueuedAction[]) => {
    setQueue(next);
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(next)); } catch {}
  }, []);

  const flushQueue = useCallback(async (items: QueuedAction[]) => {
    if (items.length === 0) return;
    setSyncing(true);
    const remaining: QueuedAction[] = [];
    for (const item of items) {
      try {
        const url = item.kind === "STATUS" ? `/api/driver/shipments/${item.shipmentId}/status` : `/api/driver/shipments/${item.shipmentId}/delay`;
        const payload = item.kind === "STATUS"
          ? { status: item.status, note: item.note, clientEventId: item.clientEventId }
          : { lateReason: item.lateReason, lateNextAction: item.lateNextAction, clientEventId: item.clientEventId };
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) remaining.push({ ...item, error: data.error || `Rejected (${res.status})` });
      } catch {
        remaining.push({ ...item, error: "Offline — waiting for connection" });
      }
    }
    saveQueue(remaining);
    setSyncing(false);
    router.refresh();
  }, [router, saveQueue]);

  useEffect(() => {
    const onOnline = () => flushQueue(queue);
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [flushQueue, queue]);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleStatusSubmit(e: React.FormEvent<HTMLFormElement>, job: JobItem) {
    e.preventDefault();
    setBannerError("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const status = String(fd.get("status") || "");
    const note = String(fd.get("note") || "").trim();
    if (!status) return;
    if (status === "DELIVERED" && job.pods.length === 0) {
      return setBannerError("Add a delivery photo or PDF first before marking Delivered.");
    }
    const clientEventId = makeClientEventId(`${job.id}-st`);
    const entry: QueuedAction = { kind: "STATUS", clientEventId, shipmentId: job.id, trackingNumber: job.trackingNumber, status, note };
    if (!navigator.onLine) { saveQueue([...queue, entry]); form.reset(); return; }
    setSyncing(true);
    try {
      const res = await fetch(`/api/driver/shipments/${job.id}/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, note, clientEventId }) });
      const data = await res.json().catch(() => ({}));
      setSyncing(false);
      if (!res.ok) return setBannerError(data.error || "Status update failed.");
      form.reset();
      router.refresh();
    } catch {
      setSyncing(false);
      saveQueue([...queue, { ...entry, error: "Network dropped — queued offline." }]);
      form.reset();
    }
  }

  async function handlePodUpload(file: File | undefined, jobId: string) {
    if (!file) return;
    setBannerError("");
    const fd = new FormData();
    fd.set("shipmentId", jobId);
    fd.set("docType", "PROOF_OF_DELIVERY");
    fd.set("file", file);
    setUploadingId(jobId);
    try {
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      setUploadingId(null);
      if (!res.ok) return setBannerError(data.error || "Delivery photo upload failed.");
      router.refresh();
    } catch {
      setUploadingId(null);
      setBannerError("Network required to upload delivery photo.");
    }
  }

  async function handleDelaySubmit(e: React.FormEvent<HTMLFormElement>, job: JobItem) {
    e.preventDefault();
    setBannerError("");
    const fd = new FormData(e.currentTarget);
    const lateReason = String(fd.get("lateReason") || "").trim();
    const lateNextAction = String(fd.get("lateNextAction") || "").trim();
    if (!lateReason || !lateNextAction) return;
    const clientEventId = makeClientEventId(`${job.id}-dl`);
    const entry: QueuedAction = { kind: "DELAY", clientEventId, shipmentId: job.id, trackingNumber: job.trackingNumber, lateReason, lateNextAction };
    if (!navigator.onLine) { saveQueue([...queue, entry]); setDelayOpenId(null); return; }
    setSyncing(true);
    try {
      const res = await fetch(`/api/driver/shipments/${job.id}/delay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lateReason, lateNextAction, clientEventId }) });
      const data = await res.json().catch(() => ({}));
      setSyncing(false);
      if (!res.ok) return setBannerError(data.error || "Could not report delay.");
      setDelayOpenId(null);
      router.refresh();
    } catch {
      setSyncing(false);
      saveQueue([...queue, { ...entry, error: "Network dropped — delay queued offline." }]);
      setDelayOpenId(null);
    }
  }
  return (
    <div className="min-h-svh bg-[var(--color-surface)] pb-16 text-[var(--color-ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-canvas)]">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-3 py-3">
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--color-steel)]">
              Driver Portal (Demo)
            </span>
            <h1 className="text-base font-bold leading-snug text-[var(--color-navy)] break-words">
              {driverName}
            </h1>
          </div>

          <div className="relative flex shrink-0 items-center gap-2">
            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-xs font-bold ${
                !isOnline || queue.length > 0
                  ? "bg-[var(--color-status-warn-bg)] text-[var(--color-status-warn)]"
                  : "bg-[var(--color-status-ok-bg)] text-[var(--color-status-ok)]"
              }`}
            >
              {syncing ? (
                <><ArrowsClockwise size={14} weight="bold" className="animate-spin" /><span>Syncing</span></>
              ) : !isOnline ? (
                <><CloudSlash size={14} weight="bold" /><span>Offline ({queue.length})</span></>
              ) : queue.length > 0 ? (
                <span>Queued ({queue.length})</span>
              ) : (
                <><CheckCircle size={14} weight="bold" /><span>Synced</span></>
              )}
            </span>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Driver menu"
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs font-bold text-[var(--color-navy)]"
            >
              <DotsThreeVertical size={18} weight="bold" aria-hidden="true" />
              <span>Menu</span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute top-12 right-0 z-40 w-44 space-y-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-2.5 shadow-lg"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-[var(--color-ink-muted)]">Theme</span>
                  <ThemeToggle />
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold text-[var(--color-navy)]"
                >
                  <SignOut size={15} weight="bold" aria-hidden="true" />
                  <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-lg space-y-5 px-3 py-4">
        {queue.length > 0 && (
          <section className="rounded-[10px] border border-[var(--color-status-warn)] bg-[var(--color-status-warn-bg)] p-3 text-xs text-[var(--color-status-warn)]">
            <div className="flex items-center justify-between gap-2">
              <strong className="font-bold">{queue.length} pending update(s) awaiting confirmation</strong>
              <button type="button" onClick={() => flushQueue(queue)} disabled={syncing} className="rounded-[8px] bg-[var(--color-navy)] px-2.5 py-1 font-bold text-[var(--color-canvas)]">
                Sync now
              </button>
            </div>
            <ul className="mt-2 space-y-1.5 border-t border-[var(--color-status-warn)]/25 pt-2">
              {queue.map((q) => (
                <li key={q.clientEventId} className="flex items-center justify-between gap-2">
                  <span><strong className="tracking-code">{q.trackingNumber}</strong>: {q.kind === "STATUS" ? labelEnum(q.status) : "Delay report"}{q.error ? ` — ${q.error}` : ""}</span>
                  <button type="button" onClick={() => saveQueue(queue.filter((x) => x.clientEventId !== q.clientEventId))} className="underline">Dismiss</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {bannerError && (
          <div role="alert" className="flex items-start gap-2 rounded-[8px] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3 text-xs font-medium text-[var(--color-status-danger)]">
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" /><span>{bannerError}</span>
          </div>
        )}
        <section aria-labelledby="active-jobs-heading" className="space-y-4">
          <h2 id="active-jobs-heading" className="text-base font-bold text-[var(--color-navy)]">
            Active jobs ({activeJobs.length})
          </h2>

          {activeJobs.length === 0 && (
            <p className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 text-sm text-[var(--color-ink-muted)]">
              No active shipments assigned to you right now.
            </p>
          )}

          {activeJobs.map((job) => {
            const steps = getRouteSteps(job.borderPoint);
            const currentStepIdx = getStepIndex(job.currentStatus, steps);
            const chosenStatus = selectedNext[job.id] ?? job.validNextStatuses[0] ?? "";
            const missingProofForDelivered = chosenStatus === "DELIVERED" && job.pods.length === 0;

            return (
              <article key={job.id} className="space-y-3.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="tracking-code text-sm font-bold text-[var(--color-navy)]">{job.trackingNumber}</span>
                    {job.truckPlate && (
                      <span className="ml-2 rounded-[6px] bg-[var(--color-steel-tint)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--color-steel)]">
                        {job.truckPlate}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {job.isLate && (
                      <span className="rounded-[6px] bg-[var(--color-status-danger-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-status-danger)]">
                        Late
                      </span>
                    )}
                    <span className="rounded-[6px] bg-[var(--color-steel-tint)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-navy)]">
                      {labelEnum(job.currentStatus)}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-[var(--color-ink)]">{job.origin} to {job.destination}</p>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                    {job.borderPoint ? `Border: ${job.borderPoint} · ` : "Domestic · "}
                    {labelEnum(job.cargoType)} ({job.weightKg.toLocaleString()} kg) · Due {formatShortDate(job.dueDate)}
                  </p>
                </div>

                {/* Step-based route progress (no percentages) */}
                <div aria-label="Route steps" className="flex flex-wrap items-center gap-1 text-[11px]">
                  {steps.map((step, i) => {
                    const done = currentStepIdx >= i;
                    const active = currentStepIdx === i;
                    return (
                      <span key={step.key} className="inline-flex items-center gap-1">
                        <span
                          className={`rounded-[6px] px-2 py-0.5 font-bold ${
                            active
                              ? "bg-[#F97316] text-[#0B1F3A]"
                              : done
                                ? "bg-[var(--color-steel-tint)] text-[var(--color-navy)]"
                                : "bg-[var(--color-surface)] text-[var(--color-ink-muted)]"
                          }`}
                        >
                          {step.label}
                        </span>
                        {i < steps.length - 1 && (
                          <span aria-hidden="true" className="text-[var(--color-ink-muted)]">→</span>
                        )}
                      </span>
                    );
                  })}
                </div>

                {job.isLate && job.lateReason && (
                  <p className="rounded-[8px] bg-[var(--color-status-danger-bg)] p-2.5 text-xs text-[var(--color-status-danger)]">
                    <strong>Delay:</strong> {job.lateReason}{job.lateNextAction ? ` · Next: ${job.lateNextAction}` : ""}
                  </p>
                )}

                {/* Delivery proof upload: primary orange while missing for Delivered, outlined once uploaded */}
                <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--color-navy)]">
                      Delivery proof ({job.pods.length})
                    </span>
                    <label
                      className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-bold transition-colors ${
                        missingProofForDelivered
                          ? "bg-[#F97316] text-[#0B1F3A] hover:bg-[#EA580C]"
                          : "border border-[var(--color-navy)] bg-[var(--color-canvas)] text-[var(--color-navy)] hover:bg-[var(--color-surface)]"
                      }`}
                    >
                      <Camera size={16} weight="bold" aria-hidden="true" />
                      <span>
                        {uploadingId === job.id
                          ? "Uploading..."
                          : job.pods.length === 0
                            ? "Add delivery photo"
                            : "Add another photo"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        capture="environment"
                        disabled={uploadingId === job.id}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.currentTarget.value = "";
                          handlePodUpload(f, job.id);
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {job.pods.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-[8px] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs">
                      <span className="flex min-w-0 items-center gap-1.5 truncate font-medium">
                        <FilePdf size={15} weight="bold" className="shrink-0 text-[var(--color-steel)]" aria-hidden="true" />
                        <span className="truncate">{p.originalFilename}</span>
                      </span>
                      <a href={`/api/documents/${p.id}`} target="_blank" rel="noreferrer" className="ml-2 shrink-0 font-bold text-[var(--color-steel)] underline">
                        Open
                      </a>
                    </div>
                  ))}
                </div>

                {/* Next valid status: disabled while proof is missing for Delivered */}
                {job.validNextStatuses.length > 0 && (
                  <form onSubmit={(e) => handleStatusSubmit(e, job)} className="space-y-2.5 border-t border-[var(--color-border)] pt-3">
                    <label htmlFor={`st-${job.id}`} className="block text-xs font-bold text-[var(--color-navy)]">
                      Next valid status
                    </label>
                    <select
                      id={`st-${job.id}`}
                      name="status"
                      value={chosenStatus}
                      onChange={(e) => setSelectedNext((prev) => ({ ...prev, [job.id]: e.target.value }))}
                      className="min-h-11 w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm font-semibold text-[var(--color-ink)]"
                    >
                      {job.validNextStatuses.map((s) => (
                        <option key={s} value={s}>
                          {labelEnum(s)}
                        </option>
                      ))}
                    </select>
                    <input
                      name="note"
                      placeholder="Checkpoint note (optional)"
                      className="min-h-11 w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm text-[var(--color-ink)]"
                    />
                    {missingProofForDelivered && (
                      <p className="text-xs font-semibold text-[var(--color-status-warn)]">
                        Add a delivery photo above to enable marking this job Delivered.
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={missingProofForDelivered}
                      className={`min-h-11 w-full rounded-[8px] px-4 py-2.5 text-sm font-bold transition-colors ${
                        missingProofForDelivered
                          ? "cursor-not-allowed border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] opacity-60"
                          : "bg-[#F97316] text-[#0B1F3A] hover:bg-[#EA580C]"
                      }`}
                    >
                      Save status update
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-3">
                  <a
                    href={`tel:${job.customerPhone}`}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--color-navy)] bg-[var(--color-canvas)] px-3 py-2 text-xs font-bold text-[var(--color-navy)]"
                  >

                    <Phone size={15} weight="bold" aria-hidden="true" />
                    <span>Call customer</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setDelayOpenId(delayOpenId === job.id ? null : job.id)}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] px-3 py-2 text-xs font-bold text-[var(--color-status-danger)]"
                  >
                    <Warning size={15} weight="bold" aria-hidden="true" />
                    <span>{delayOpenId === job.id ? "Close delay" : "Report delay"}</span>
                  </button>
                </div>

                {delayOpenId === job.id && (
                  <form onSubmit={(e) => handleDelaySubmit(e, job)} className="space-y-2.5 rounded-[8px] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3">
                    <p className="text-xs font-bold text-[var(--color-status-danger)]">Report delay to dispatch</p>
                    <input name="lateReason" defaultValue={job.lateReason || ""} required placeholder="Delay reason (e.g. Border queue)" className="min-h-10 w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 py-1.5 text-xs text-[var(--color-ink)]" />
                    <input name="lateNextAction" defaultValue={job.lateNextAction || ""} required placeholder="Next action (e.g. Clearing by 16:00 EAT)" className="min-h-10 w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 py-1.5 text-xs text-[var(--color-ink)]" />
                    <button type="submit" className="min-h-10 w-full rounded-[8px] bg-[#F97316] px-3 py-2 text-xs font-bold text-[#0B1F3A]">Submit delay report</button>
                  </form>
                )}

                <details className="border-t border-[var(--color-border)] pt-2 text-xs">
                  <summary className="cursor-pointer font-semibold text-[var(--color-steel)]">Status history ({job.history.length})</summary>
                  <ul className="mt-2 space-y-1.5 text-[var(--color-ink-muted)]">
                    {job.history.map((h) => (<li key={h.id}><strong className="text-[var(--color-ink)]">{labelEnum(h.status)}</strong> — {h.note || "Updated"} ({formatDateTimeEAT(h.createdAt)})</li>))}
                  </ul>
                </details>
              </article>
            );
          })}
        </section>

        <section aria-labelledby="completed-jobs-heading" className="space-y-3 border-t border-[var(--color-border)] pt-5">
          <div className="flex items-center justify-between">
            <h2 id="completed-jobs-heading" className="text-base font-bold text-[var(--color-navy)]">Completed jobs ({completedJobs.length})</h2>
            <span className="rounded-[6px] bg-[var(--color-steel-tint)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-ink-muted)]">Read-only</span>
          </div>
          {completedJobs.length === 0 ? (
            <p className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 text-xs text-[var(--color-ink-muted)]">No completed jobs yet.</p>
          ) : (
            completedJobs.map((job) => (
              <article key={job.id} className="space-y-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 opacity-90">
                <div className="flex items-center justify-between gap-2">
                  <span className="tracking-code text-xs font-bold text-[var(--color-navy)]">{job.trackingNumber}</span>
                  <span className="rounded-[6px] bg-[var(--color-status-ok-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-status-ok)]">{labelEnum(job.currentStatus)}</span>
                </div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">{job.origin} to {job.destination}</p>
                <p className="text-xs text-[var(--color-ink-muted)]">Delivery proof files: {job.pods.length} · Due {formatShortDate(job.dueDate)}</p>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
