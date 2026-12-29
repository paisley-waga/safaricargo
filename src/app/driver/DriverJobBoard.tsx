"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowsClockwise, Camera, CheckCircle, CloudSlash, FilePdf, Phone, SignOut, Warning, WarningCircle } from "@phosphor-icons/react";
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
const PROGRESS_MAP: Record<string, number> = {
  CREATED: 12, ASSIGNED: 25, PICKED_UP: 42, IN_TRANSIT: 60,
  AT_BORDER: 74, AWAITING_CLEARANCE: 82, CLEARED: 92, DELIVERED: 100, CANCELLED: 0,
};

export function DriverJobBoard({ driverName, initialJobs }: { driverName: string; initialJobs: JobItem[] }) {
  const router = useRouter();
  const [queue, setQueue] = useState<QueuedAction[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [bannerError, setBannerError] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [delayOpenId, setDelayOpenId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const activeJobs = initialJobs.filter((j) => j.currentStatus !== "DELIVERED" && j.currentStatus !== "CANCELLED");
  const completedJobs = initialJobs.filter((j) => j.currentStatus === "DELIVERED" || j.currentStatus === "CANCELLED");

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    try { const s = localStorage.getItem(QUEUE_KEY); if (s) setQueue(JSON.parse(s)); } catch {}
  }, []);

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
    const onOnline = () => { setIsOnline(true); flushQueue(queue); };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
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
    const fd = new FormData(e.currentTarget);
    const status = String(fd.get("status") || "");
    const note = String(fd.get("note") || "").trim();
    if (!status) return;
    if (status === "DELIVERED" && job.pods.length === 0) {
      return setBannerError("Upload a Proof of Delivery photo or PDF first before marking Delivered.");
    }
    const clientEventId = `${job.id}-st-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const entry: QueuedAction = { kind: "STATUS", clientEventId, shipmentId: job.id, trackingNumber: job.trackingNumber, status, note };
    if (!navigator.onLine) { saveQueue([...queue, entry]); e.currentTarget.reset(); return; }
    setSyncing(true);
    try {
      const res = await fetch(`/api/driver/shipments/${job.id}/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, note, clientEventId }) });
      const data = await res.json().catch(() => ({}));
      setSyncing(false);
      if (!res.ok) return setBannerError(data.error || "Status update failed.");
      e.currentTarget.reset();
      router.refresh();
    } catch {
      setSyncing(false);
      saveQueue([...queue, { ...entry, error: "Network dropped — queued offline." }]);
      e.currentTarget.reset();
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
      if (!res.ok) return setBannerError(data.error || "POD upload failed.");
      router.refresh();
    } catch {
      setUploadingId(null);
      setBannerError("Network required to upload Proof of Delivery photo.");
    }
  }

  async function handleDelaySubmit(e: React.FormEvent<HTMLFormElement>, job: JobItem) {
    e.preventDefault();
    setBannerError("");
    const fd = new FormData(e.currentTarget);
    const lateReason = String(fd.get("lateReason") || "").trim();
    const lateNextAction = String(fd.get("lateNextAction") || "").trim();
    if (!lateReason || !lateNextAction) return;
    const clientEventId = `${job.id}-dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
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
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--color-steel)]">Driver Portal (Demo)</span>
            <h1 className="truncate text-base font-bold text-[var(--color-navy)]">{driverName}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span aria-live="polite" className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-xs font-bold ${!isOnline || queue.length > 0 ? "bg-[var(--color-status-warn-bg)] text-[var(--color-status-warn)]" : "bg-[var(--color-status-ok-bg)] text-[var(--color-status-ok)]"}`}>
              {syncing ? (<><ArrowsClockwise size={14} weight="bold" className="animate-spin" /><span>Syncing</span></>) : !isOnline ? (<><CloudSlash size={14} weight="bold" /><span>Offline ({queue.length})</span></>) : queue.length > 0 ? (<span>Queued ({queue.length})</span>) : (<><CheckCircle size={14} weight="bold" /><span>Synced</span></>)}
            </span>
            <ThemeToggle />
            <button type="button" onClick={handleSignOut} disabled={signingOut} className="inline-flex min-h-10 items-center gap-1 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-navy)]">
              <SignOut size={15} weight="bold" /><span>Exit</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-lg space-y-5 px-3 py-4">
        {queue.length > 0 && (
          <section className="rounded-[10px] border border-[var(--color-status-warn)] bg-[var(--color-status-warn-bg)] p-3 text-xs text-[var(--color-status-warn)]">
            <div className="flex items-center justify-between gap-2">
              <strong className="font-bold">{queue.length} pending update(s) awaiting confirmation</strong>
              <button type="button" onClick={() => flushQueue(queue)} disabled={syncing} className="rounded-[8px] bg-[var(--color-navy)] px-2.5 py-1 font-bold text-[#FFFFFF]">Sync now</button>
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
          <div className="flex items-center justify-between">
            <h2 id="active-jobs-heading" className="text-base font-bold text-[var(--color-navy)]">Active jobs ({activeJobs.length})</h2>
            <span className="text-xs text-[var(--color-ink-muted)]">360px field view</span>
          </div>

          {activeJobs.length === 0 && (
            <p className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 text-sm text-[var(--color-ink-muted)]">No active shipments assigned to you right now.</p>
          )}

          {activeJobs.map((job) => {
            const pct = PROGRESS_MAP[job.currentStatus] ?? 15;
            const needsPod = job.validNextStatuses.includes("DELIVERED") && job.pods.length === 0;
            return (
              <article key={job.id} className="space-y-3.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="tracking-code text-sm font-bold text-[var(--color-navy)]">{job.trackingNumber}</span>
                    {job.truckPlate && <span className="ml-2 rounded-[6px] bg-[var(--color-steel-tint)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--color-steel)]">{job.truckPlate}</span>}
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {job.isLate && <span className="rounded-[6px] bg-[var(--color-status-danger-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-status-danger)]">Late</span>}
                    <span className="rounded-[6px] bg-[var(--color-steel-tint)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-navy)]">{labelEnum(job.currentStatus)}</span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-[var(--color-ink)]">{job.origin} to {job.destination}</p>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{job.borderPoint ? `Border: ${job.borderPoint} · ` : "Domestic · "}{labelEnum(job.cargoType)} ({job.weightKg.toLocaleString()} kg) · Due {formatShortDate(job.dueDate)}</p>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-semibold text-[var(--color-ink-muted)]"><span>Route progress</span><span className="tabular-digits">{pct}%</span></div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#D5DCE4]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-[var(--color-navy)] transition-all" />
                  </div>
                </div>

                {job.isLate && job.lateReason && (
                  <p className="rounded-[8px] bg-[var(--color-status-danger-bg)] p-2.5 text-xs text-[var(--color-status-danger)]"><strong>Delay:</strong> {job.lateReason}{job.lateNextAction ? ` · Next: ${job.lateNextAction}` : ""}</p>
                )}

                {job.validNextStatuses.length > 0 && (
                  <form onSubmit={(e) => handleStatusSubmit(e, job)} className="space-y-2.5 border-t border-[var(--color-border)] pt-3">
                    <label htmlFor={`st-${job.id}`} className="block text-xs font-bold text-[var(--color-navy)]">Next valid status</label>
                    <select id={`st-${job.id}`} name="status" defaultValue={job.validNextStatuses[0]} className="min-h-11 w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm font-semibold text-[var(--color-ink)]">
                      {job.validNextStatuses.map((s) => (
                        <option key={s} value={s}>{labelEnum(s)}{s === "DELIVERED" && job.pods.length === 0 ? " (Upload POD first)" : ""}</option>
                      ))}
                    </select>
                    <input name="note" placeholder="Checkpoint note (optional)" className="min-h-11 w-full rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm text-[var(--color-ink)]" />
                    {needsPod && <p className="text-[11px] font-semibold text-[var(--color-status-warn)]">Proof of delivery is required before marking this job Delivered.</p>}
                    <button type="submit" className="min-h-11 w-full rounded-[8px] bg-[#F97316] px-4 py-2.5 text-sm font-bold text-[#0B1F3A] hover:bg-[#EA580C]">Save status update</button>
                  </form>
                )}
                <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--color-navy)]">Proof of delivery ({job.pods.length})</span>
                    <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#F97316] px-3 py-1.5 text-xs font-bold text-[#0B1F3A] hover:bg-[#EA580C]">
                      <Camera size={16} weight="bold" />
                      <span>{uploadingId === job.id ? "Uploading..." : "Camera / Upload POD"}</span>
                      <input type="file" accept="image/jpeg,image/png,application/pdf" capture="environment" disabled={uploadingId === job.id} onChange={(e) => { const f = e.target.files?.[0]; e.currentTarget.value = ""; handlePodUpload(f, job.id); }} className="sr-only" />
                    </label>
                  </div>
                  {job.pods.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-[8px] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs">
                      <span className="flex min-w-0 items-center gap-1.5 truncate font-medium"><FilePdf size={15} weight="bold" className="shrink-0 text-[var(--color-steel)]" /><span className="truncate">{p.originalFilename}</span></span>
                      <a href={`/api/documents/${p.id}`} target="_blank" rel="noreferrer" className="ml-2 shrink-0 font-bold text-[var(--color-steel)] underline">Open</a>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-3">
                  <a href={`tel:${job.customerPhone}`} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--color-navy)] bg-[var(--color-canvas)] px-3 py-2 text-xs font-bold text-[var(--color-navy)]">
                    <Phone size={15} weight="bold" /><span className="truncate">Call {job.customerName.split(" ")[0]}</span>
                  </a>
                  <button type="button" onClick={() => setDelayOpenId(delayOpenId === job.id ? null : job.id)} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] px-3 py-2 text-xs font-bold text-[var(--color-status-danger)]">
                    <Warning size={15} weight="bold" /><span>{delayOpenId === job.id ? "Close delay" : "Report delay"}</span>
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
                <p className="text-xs text-[var(--color-ink-muted)]">POD files: {job.pods.length} · Due {formatShortDate(job.dueDate)}</p>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
