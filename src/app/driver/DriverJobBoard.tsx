"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowsClockwise,
  Camera,
  CheckCircle,
  CloudSlash,
  FilePdf,
  Phone,
  SignOut,
  Warning,
  WarningCircle,
} from "@phosphor-icons/react";
import { formatDateTimeEAT, formatShortDate, labelEnum } from "@/lib/format";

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
    try {
      const saved = localStorage.getItem(QUEUE_KEY);
      if (saved) setQueue(JSON.parse(saved));
    } catch {}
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
        const url = item.kind === "STATUS"
          ? `/api/driver/shipments/${item.shipmentId}/status`
          : `/api/driver/shipments/${item.shipmentId}/delay`;
        const payload = item.kind === "STATUS"
          ? { status: item.status, note: item.note, clientEventId: item.clientEventId }
          : { lateReason: item.lateReason, lateNextAction: item.lateNextAction, clientEventId: item.clientEventId };
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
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
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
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
      setBannerError("Upload a Proof of Delivery photo or PDF first before marking Delivered.");
      return;
    }

    const clientEventId = `${job.id}-st-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const entry: QueuedAction = { kind: "STATUS", clientEventId, shipmentId: job.id, trackingNumber: job.trackingNumber, status, note };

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

    if (!navigator.onLine) {
      saveQueue([...queue, entry]);
      setDelayOpenId(null);
      return;
    }

    setSyncing(true);
    try {
      const res = await fetch(`/api/driver/shipments/${job.id}/delay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lateReason, lateNextAction, clientEventId }),
      });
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
    <div className="min-h-svh bg-[#F4F6F9] pb-16 text-[#111827]">
      <header className="sticky top-0 z-30 border-b border-[#D5DCE4] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-3 py-3">
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1D4E89]">
              Driver Portal (Demo)
            </span>
            <h1 className="truncate text-base font-bold text-[#0B1F3A]">{driverName}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-xs font-bold ${
                !isOnline || queue.length > 0
                  ? "bg-[#FFFBEB] text-[#B45309]"
                  : "bg-[#ECFDF3] text-[#15803D]"
              }`}
            >
              {syncing ? (
                <><ArrowsClockwise size={14} weight="bold" className="animate-spin" aria-hidden="true" /><span>Syncing</span></>
              ) : !isOnline ? (
                <><CloudSlash size={14} weight="bold" aria-hidden="true" /><span>Offline ({queue.length})</span></>
              ) : queue.length > 0 ? (
                <span>Queued ({queue.length})</span>
              ) : (
                <><CheckCircle size={14} weight="bold" aria-hidden="true" /><span>Synced</span></>
              )}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-10 items-center gap-1 rounded-[8px] border border-[#D5DCE4] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-bold text-[#0B1F3A] hover:bg-[#F4F6F9]"
            >
              <SignOut size={15} weight="bold" aria-hidden="true" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-lg space-y-5 px-3 py-4">
        {queue.length > 0 && (
          <section className="rounded-[10px] border border-[#B45309] bg-[#FFFBEB] p-3 text-xs text-[#B45309]">
            <div className="flex items-center justify-between gap-2">
              <strong className="font-bold">{queue.length} pending update(s) awaiting server confirmation</strong>
              <button type="button" onClick={() => flushQueue(queue)} disabled={syncing} className="rounded-[8px] bg-[#0B1F3A] px-2.5 py-1 font-bold text-[#FFFFFF]">
                Sync now
              </button>
            </div>
            <ul className="mt-2 space-y-1.5 border-t border-[#B45309]/25 pt-2">
              {queue.map((q) => (
                <li key={q.clientEventId} className="flex items-center justify-between gap-2">
                  <span>
                    <strong className="tracking-code">{q.trackingNumber}</strong>:{" "}
                    {q.kind === "STATUS" ? labelEnum(q.status) : "Delay report"}
                    {q.error ? ` — ${q.error}` : ""}
                  </span>
                  <button type="button" onClick={() => saveQueue(queue.filter((x) => x.clientEventId !== q.clientEventId))} className="underline">
                    Dismiss
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {bannerError && (
          <div role="alert" className="flex items-start gap-2 rounded-[8px] border border-[#B91C1C] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]">
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{bannerError}</span>
          </div>
        )}
        <section aria-labelledby="active-jobs-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="active-jobs-heading" className="text-base font-bold text-[#0B1F3A]">
              Active jobs ({activeJobs.length})
            </h2>
            <span className="text-xs text-[#4B5563]">360px field view</span>
          </div>

          {activeJobs.length === 0 && (
            <p className="rounded-[10px] border border-[#D5DCE4] bg-[#FFFFFF] p-4 text-sm text-[#4B5563]">
              No active shipments assigned to you right now.
            </p>
          )}

          {activeJobs.map((job) => {
            const pct = PROGRESS_MAP[job.currentStatus] ?? 15;
            const needsPodForNext = job.validNextStatuses.includes("DELIVERED") && job.pods.length === 0;
            return (
              <article key={job.id} className="space-y-3.5 rounded-[10px] border border-[#D5DCE4] bg-[#FFFFFF] p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="tracking-code text-sm font-bold text-[#0B1F3A]">{job.trackingNumber}</span>
                    {job.truckPlate && (
                      <span className="ml-2 rounded-[6px] bg-[#E8EEF6] px-1.5 py-0.5 text-[11px] font-bold text-[#1D4E89]">
                        {job.truckPlate}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {job.isLate && (
                      <span className="rounded-[6px] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                        Late
                      </span>
                    )}
                    <span className="rounded-[6px] bg-[#E8EEF6] px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A]">
                      {labelEnum(job.currentStatus)}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-[#111827]">
                    {job.origin} to {job.destination}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {job.borderPoint ? `Border: ${job.borderPoint} · ` : "Domestic · "}
                    {labelEnum(job.cargoType)} ({job.weightKg.toLocaleString()} kg) · Due {formatShortDate(job.dueDate)}
                  </p>
                </div>

                {/* Progress line */}
                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#4B5563]">
                    <span>Route progress</span>
                    <span className="tabular-digits">{pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#D5DCE4]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-[#0B1F3A] transition-all" />
                  </div>
                </div>

                {job.isLate && job.lateReason && (
                  <p className="rounded-[8px] bg-[#FEF2F2] p-2.5 text-xs text-[#B91C1C]">
                    <strong>Delay:</strong> {job.lateReason}
                    {job.lateNextAction ? ` · Next: ${job.lateNextAction}` : ""}
                  </p>
                )}

                {/* Valid next status update */}
                {job.validNextStatuses.length > 0 && (
                  <form onSubmit={(e) => handleStatusSubmit(e, job)} className="space-y-2.5 border-t border-[#D5DCE4] pt-3">
                    <label htmlFor={`st-${job.id}`} className="block text-xs font-bold text-[#0B1F3A]">
                      Next valid status
                    </label>
                    <select
                      id={`st-${job.id}`}
                      name="status"
                      defaultValue={job.validNextStatuses[0]}
                      className="min-h-11 w-full rounded-[8px] border border-[#D5DCE4] bg-[#FFFFFF] px-3 py-2 text-sm font-semibold text-[#111827]"
                    >
                      {job.validNextStatuses.map((s) => (
                        <option key={s} value={s}>
                          {labelEnum(s)}{s === "DELIVERED" && job.pods.length === 0 ? " (Upload POD first)" : ""}
                        </option>
                      ))}
                    </select>
                    <input
                      name="note"
                      placeholder="Checkpoint note (optional)"
                      className="min-h-11 w-full rounded-[8px] border border-[#D5DCE4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827]"
                    />
                    {needsPodForNext && (
                      <p className="text-[11px] font-semibold text-[#B45309]">
                        Proof of delivery is required before marking this job Delivered.
                      </p>
                    )}
                    <button
                      type="submit"
                      className="min-h-11 w-full rounded-[8px] bg-[#F97316] px-4 py-2.5 text-sm font-bold text-[#0B1F3A] transition-colors hover:bg-[#EA580C]"
                    >
                      Save status update
                    </button>
                  </form>
                )}
        <section aria-labelledby="active-jobs-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="active-jobs-heading" className="text-base font-bold text-[#0B1F3A]">
              Active jobs ({activeJobs.length})
            </h2>
            <span className="text-xs text-[#4B5563]">360px field view</span>
          </div>

          {activeJobs.length === 0 && (
            <p className="rounded-[10px] border border-[#D5DCE4] bg-[#FFFFFF] p-4 text-sm text-[#4B5563]">
              No active shipments assigned to you right now.
            </p>
          )}

          {activeJobs.map((job) => {
            const pct = PROGRESS_MAP[job.currentStatus] ?? 15;
            const needsPodForNext = job.validNextStatuses.includes("DELIVERED") && job.pods.length === 0;
            return (
              <article key={job.id} className="space-y-3.5 rounded-[10px] border border-[#D5DCE4] bg-[#FFFFFF] p-4 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="tracking-code text-sm font-bold text-[#0B1F3A]">{job.trackingNumber}</span>
                    {job.truckPlate && (
                      <span className="ml-2 rounded-[6px] bg-[#E8EEF6] px-1.5 py-0.5 text-[11px] font-bold text-[#1D4E89]">
                        {job.truckPlate}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {job.isLate && (
                      <span className="rounded-[6px] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                        Late
                      </span>
                    )}
                    <span className="rounded-[6px] bg-[#E8EEF6] px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A]">
                      {labelEnum(job.currentStatus)}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-[#111827]">
                    {job.origin} to {job.destination}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {job.borderPoint ? `Border: ${job.borderPoint} · ` : "Domestic · "}
                    {labelEnum(job.cargoType)} ({job.weightKg.toLocaleString()} kg) · Due {formatShortDate(job.dueDate)}
                  </p>
                </div>

                {/* Progress line */}
                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#4B5563]">
                    <span>Route progress</span>
                    <span className="tabular-digits">{pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#D5DCE4]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-[#0B1F3A] transition-all" />
                  </div>
                </div>

                {job.isLate && job.lateReason && (
                  <p className="rounded-[8px] bg-[#FEF2F2] p-2.5 text-xs text-[#B91C1C]">
                    <strong>Delay:</strong> {job.lateReason}
                    {job.lateNextAction ? ` · Next: ${job.lateNextAction}` : ""}
                  </p>
                )}

                {/* Valid next status update */}
                {job.validNextStatuses.length > 0 && (
                  <form onSubmit={(e) => handleStatusSubmit(e, job)} className="space-y-2.5 border-t border-[#D5DCE4] pt-3">
                    <label htmlFor={`st-${job.id}`} className="block text-xs font-bold text-[#0B1F3A]">
                      Next valid status
                    </label>
                    <select
                      id={`st-${job.id}`}
                      name="status"
                      defaultValue={job.validNextStatuses[0]}
                      className="min-h-11 w-full rounded-[8px] border border-[#D5DCE4] bg-[#FFFFFF] px-3 py-2 text-sm font-semibold text-[#111827]"
                    >
                      {job.validNextStatuses.map((s) => (
                        <option key={s} value={s}>
                          {labelEnum(s)}{s === "DELIVERED" && job.pods.length === 0 ? " (Upload POD first)" : ""}
                        </option>
                      ))}
                    </select>
                    <input
                      name="note"
                      placeholder="Checkpoint note (optional)"
                      className="min-h-11 w-full rounded-[8px] border border-[#D5DCE4] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827]"
                    />
                    {needsPodForNext && (
                      <p className="text-[11px] font-semibold text-[#B45309]">
                        Proof of delivery is required before marking this job Delivered.
                      </p>
                    )}
                    <button
                      type="submit"
                      className="min-h-11 w-full rounded-[8px] bg-[#F97316] px-4 py-2.5 text-sm font-bold text-[#0B1F3A] transition-colors hover:bg-[#EA580C]"
                    >
                      Save status update
                    </button>
                  </form>
                )}
