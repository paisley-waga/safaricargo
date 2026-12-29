"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowsClockwise, CloudSlash, FilePdf, WarningCircle } from "@phosphor-icons/react";
import { formatDateTimeEAT, formatShortDate, labelEnum } from "@/lib/format";

type JobItem = {
  id: string; trackingNumber: string; customerName: string; origin: string; destination: string;
  borderPoint: string | null; cargoType: string; weightKg: number; dueDate: string;
  currentStatus: string; isLate: boolean; lateReason: string | null; truckPlate: string | null;
  history: { id: string; status: string; note: string | null; createdAt: string }[];
  pods: { id: string; originalFilename: string }[];
};

type QueuedUpdate = {
  clientEventId: string; shipmentId: string; trackingNumber: string;
  status: string; note: string; queuedAt: string; error?: string;
};

const QUEUE_KEY = "safaricargo_driver_offline_queue_v1";
const ALL_DRIVER_STATUSES = ["PICKED_UP", "IN_TRANSIT", "AT_BORDER", "AWAITING_CLEARANCE", "CLEARED", "DELIVERED"];
const BORDER_ONLY = new Set(["AT_BORDER", "AWAITING_CLEARANCE", "CLEARED"]);

export function DriverJobBoard({ initialJobs }: { initialJobs: JobItem[] }) {
  const router = useRouter();
  const [queue, setQueue] = useState<QueuedUpdate[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [bannerError, setBannerError] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    try {
      const saved = localStorage.getItem(QUEUE_KEY);
      if (saved) setQueue(JSON.parse(saved));
    } catch {}
  }, []);

  const saveQueue = useCallback((next: QueuedUpdate[]) => {
    setQueue(next);
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(next)); } catch {}
  }, []);

  const flushQueue = useCallback(async (itemsToSync: QueuedUpdate[]) => {
    if (itemsToSync.length === 0) return;
    setSyncing(true);
    const remaining: QueuedUpdate[] = [];
    for (const item of itemsToSync) {
      try {
        const res = await fetch(`/api/driver/shipments/${item.shipmentId}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: item.status, note: item.note, clientEventId: item.clientEventId }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          remaining.push({ ...item, error: data.error || `Server rejected (${res.status})` });
        }
      } catch {
        remaining.push({ ...item, error: "Still offline — waiting for network." });
      }
    }
    saveQueue(remaining);
    setSyncing(false);
    router.refresh();
  }, [router, saveQueue]);

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
      flushQueue(queue);
    }
    function handleOffline() { setIsOnline(false); }
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [flushQueue, queue]);
  async function handleStatusSubmit(e: React.FormEvent<HTMLFormElement>, job: JobItem) {
    e.preventDefault();
    setBannerError("");
    const fd = new FormData(e.currentTarget);
    const status = String(fd.get("status") || "");
    const note = String(fd.get("note") || "").trim();
    if (!status) return;

    const clientEventId = `${job.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const entry: QueuedUpdate = {
      clientEventId, shipmentId: job.id, trackingNumber: job.trackingNumber,
      status, note, queuedAt: new Date().toISOString(),
    };

    if (!navigator.onLine) {
      saveQueue([...queue, entry]);
      e.currentTarget.reset();
      return;
    }

    setSyncing(true);
    try {
      const res = await fetch(`/api/driver/shipments/${job.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note, clientEventId }),
      });
      const data = await res.json().catch(() => ({}));
      setSyncing(false);
      if (!res.ok) {
        setBannerError(data.error || "Could not update status.");
        return;
      }
      e.currentTarget.reset();
      router.refresh();
    } catch {
      setSyncing(false);
      saveQueue([...queue, { ...entry, error: "Connection dropped — queued for sync." }]);
      e.currentTarget.reset();
    }
  }

  async function handlePodUpload(e: React.FormEvent<HTMLFormElement>, jobId: string) {
    e.preventDefault();
    setBannerError("");
    const fd = new FormData(e.currentTarget);
    fd.set("shipmentId", jobId);
    fd.set("docType", "PROOF_OF_DELIVERY");
    setUploadingId(jobId);
    const res = await fetch("/api/documents", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setUploadingId(null);
    if (!res.ok) return setBannerError(data.error || "POD upload failed.");
    e.currentTarget.reset();
    router.refresh();
  }

  function dismissQueueItem(clientEventId: string) {
    saveQueue(queue.filter((q) => q.clientEventId !== clientEventId));
  }
  return (
    <div className="space-y-6">
      {(!isOnline || queue.length > 0 || syncing) && (
        <section aria-live="polite" className="rounded-[var(--radius-card)] border border-[var(--color-status-warn)] bg-[var(--color-status-warn-bg)] p-4 text-sm text-[var(--color-status-warn)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-bold">
              <CloudSlash size={18} weight="bold" aria-hidden="true" />
              <span>
                {syncing ? "Syncing updates with dispatch..." : !isOnline ? "Offline mode — updates will queue until signal returns." : `${queue.length} update(s) awaiting server confirmation`}
              </span>
            </p>
            {queue.length > 0 && (
              <button type="button" onClick={() => flushQueue(queue)} disabled={syncing} className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] bg-[var(--color-navy)] px-3 py-1.5 text-xs font-bold text-[var(--color-canvas)]">
                <ArrowsClockwise size={14} weight="bold" aria-hidden="true" />
                <span>Sync now</span>
              </button>
            )}
          </div>
          {queue.length > 0 && (
            <ul className="mt-3 space-y-2 border-t border-[var(--color-status-warn)]/30 pt-2.5 text-xs">
              {queue.map((q) => (
                <li key={q.clientEventId} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="tracking-code">{q.trackingNumber}</strong> → {labelEnum(q.status)} (Unconfirmed)
                    {q.error ? ` — ${q.error}` : ""}
                  </span>
                  <button type="button" onClick={() => dismissQueueItem(q.clientEventId)} className="underline">Dismiss</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {bannerError && (
        <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-input)] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3 text-sm text-[var(--color-status-danger)]">
          <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{bannerError}</span>
        </div>
      )}

      <h2 className="text-lg font-bold text-[var(--color-navy)]">Assigned jobs ({initialJobs.length})</h2>
      {initialJobs.length === 0 && (
        <p className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 text-sm text-[var(--color-ink-muted)]">
          No shipments assigned to you right now.
        </p>
      )}

      {initialJobs.map((job) => {
        const statuses = job.borderPoint ? ALL_DRIVER_STATUSES : ALL_DRIVER_STATUSES.filter((s) => !BORDER_ONLY.has(s));
        return (
          <article key={job.id} className="space-y-4 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tracking-code text-base font-bold text-[var(--color-navy)]">{job.trackingNumber}</span>
              <div className="flex items-center gap-1.5">
                {job.isLate && <span className="rounded-[var(--radius-input)] bg-[var(--color-status-danger-bg)] px-2 py-0.5 text-xs font-bold text-[var(--color-status-danger)]">Late</span>}
                <span className="rounded-[var(--radius-input)] bg-[var(--color-steel-tint)] px-2.5 py-1 text-xs font-bold text-[var(--color-navy)]">{labelEnum(job.currentStatus)}</span>
              </div>
            </div>

            <div className="text-sm">
              <p className="font-semibold text-[var(--color-ink)]">{job.origin} to {job.destination} {job.borderPoint ? `(via ${job.borderPoint})` : ""}</p>
              <p className="mt-0.5 text-[var(--color-ink-muted)]">{job.customerName} · {labelEnum(job.cargoType)} ({job.weightKg.toLocaleString()} kg) · Due {formatShortDate(job.dueDate)}</p>
            </div>

            <form onSubmit={(e) => handleStatusSubmit(e, job)} className="grid gap-2.5 border-t border-[var(--color-border)] pt-3 sm:grid-cols-3">
              <select name="status" defaultValue={job.currentStatus} aria-label="New shipment status" className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
                {statuses.map((s) => <option key={s} value={s}>{labelEnum(s)}</option>)}
              </select>
              <input name="note" placeholder="Checkpoint or note (optional)" className="rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
              <button type="submit" className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-2 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-orange-hover)]">Update status</button>
            </form>

            <div className="border-t border-[var(--color-border)] pt-3 text-sm">
              <p className="font-bold text-[var(--color-navy)]">Proof of delivery ({job.pods.length})</p>
              {job.pods.map((p) => (
                <div key={p.id} className="mt-1.5 flex items-center justify-between rounded-[var(--radius-input)] bg-[var(--color-surface)] px-3 py-1.5 text-xs">
                  <span className="flex items-center gap-1.5"><FilePdf size={15} weight="bold" aria-hidden="true" />{p.originalFilename}</span>
                  <a href={`/api/documents/${p.id}`} target="_blank" rel="noreferrer" className="font-semibold text-[var(--color-steel)] hover:underline">View</a>
                </div>
              ))}
              <form onSubmit={(e) => handlePodUpload(e, job.id)} className="mt-2.5 flex flex-wrap items-center gap-2">
                <input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" required className="text-xs" />
                <button type="submit" disabled={uploadingId === job.id} className="rounded-[var(--radius-button)] border border-[var(--color-navy)] px-3 py-1.5 text-xs font-bold text-[var(--color-navy)]">
                  {uploadingId === job.id ? "Uploading..." : "Upload POD"}
                </button>
              </form>
            </div>

            <details className="border-t border-[var(--color-border)] pt-2.5 text-xs">
              <summary className="cursor-pointer font-semibold text-[var(--color-steel)]">Recent status history ({job.history.length})</summary>
              <ul className="mt-2 space-y-1.5 text-[var(--color-ink-muted)]">
                {job.history.map((h) => (
                  <li key={h.id}><strong className="text-[var(--color-ink)]">{labelEnum(h.status)}</strong> — {h.note || "Updated"} ({formatDateTimeEAT(h.createdAt)})</li>
                ))}
              </ul>
            </details>
          </article>
        );
      })}
    </div>
  );
}
