"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadShipmentDocument } from "@/lib/client-upload";
import { FilePdf, WarningCircle } from "@phosphor-icons/react";
import { labelEnum } from "@/lib/format";

const ALL_STATUSES = [
  "CREATED", "ASSIGNED", "PICKED_UP", "IN_TRANSIT",
  "AT_BORDER", "AWAITING_CLEARANCE", "CLEARED", "DELIVERED", "CANCELLED",
];
const BORDER_STATUSES = new Set(["AT_BORDER", "AWAITING_CLEARANCE", "CLEARED"]);

export function ShipmentControls({
  shipment,
  drivers,
  useDirectBlob = false,
  trucks,
  documents,
}: {
  shipment: { id: string; currentStatus: string; borderPoint: string | null; driverId: string; truckId: string; isLate: boolean; lateReason: string; lateNextAction: string };
  drivers: { id: string; name: string }[];
  useDirectBlob?: boolean;
  trucks: { id: string; plateNumber: string; model: string }[];
  documents: { id: string; docType: string; originalFilename: string }[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState(shipment.currentStatus);
  const [note, setNote] = useState("");
  const [driverId, setDriverId] = useState(shipment.driverId);
  const [truckId, setTruckId] = useState(shipment.truckId);
  const [isLate, setIsLate] = useState(shipment.isLate);
  const [lateReason, setLateReason] = useState(shipment.lateReason);
  const [lateNextAction, setLateNextAction] = useState(shipment.lateNextAction);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [docType, setDocType] = useState("INVOICE");
  const [uploading, setUploading] = useState(false);

  const availableStatuses = shipment.borderPoint
    ? ALL_STATUSES
    : ALL_STATUSES.filter((s) => !BORDER_STATUSES.has(s));

  async function saveUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const res = await fetch(`/api/admin/shipments/${shipment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, note, driverId, truckId, isLate, lateReason, lateNextAction }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Update failed.");
      return;
    }
    setNote("");
    router.refresh();
  }

  async function uploadDoc(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setOkMsg("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file");
    const docType = String(fd.get("docType") || "INVOICE") as "INVOICE" | "CUSTOMS" | "PROOF_OF_DELIVERY";
    if (!(file instanceof File) || file.size === 0) {
      return setErr("Select a file to upload.");
    }
    setBusy(true);
    const res = await uploadShipmentDocument({
      file,
      shipmentId: shipment.id,
      docType,
      useDirectBlob,
    });
    setBusy(false);
    if (!res.ok) return setErr(res.error);
    form.reset();
    setOkMsg("Document uploaded and verified.");
    router.refresh();
  }
  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-input)] border border-[var(--color-status-danger)] bg-[var(--color-status-danger-bg)] p-3 text-sm text-[var(--color-status-danger)]">
          <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={saveUpdate} className="space-y-4 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-base font-bold text-[var(--color-navy)]">Update dispatch & status</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="st" className="block text-sm font-semibold">Status</label>
            <select id="st" value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              {availableStatuses.map((s) => <option key={s} value={s}>{labelEnum(s)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="drv" className="block text-sm font-semibold">Driver</label>
            <select id="drv" value={driverId} onChange={(e) => setDriverId(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              <option value="">Unassigned</option>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="trk" className="block text-sm font-semibold">Truck</label>
            <select id="trk" value={truckId} onChange={(e) => setTruckId(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              <option value="">Unassigned</option>
              {trucks.map((t) => <option key={t.id} value={t.id}>{t.plateNumber}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="note" className="block text-sm font-semibold">History note (optional)</label>
          <input id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Cleared by customs officer at border" className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] px-3 py-2 text-sm" />
        </div>
        <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
          <label className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
            <input type="checkbox" checked={isLate} onChange={(e) => setIsLate(e.target.checked)} />
            <span>Flag this shipment as Late</span>
          </label>
          {isLate && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="lReason" className="block text-xs font-bold">Reason for delay</label>
                <input id="lReason" required={isLate} value={lateReason} onChange={(e) => setLateReason(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="lAction" className="block text-xs font-bold">Next action</label>
                <input id="lAction" required={isLate} value={lateNextAction} onChange={(e) => setLateNextAction(e.target.value)} className="mt-1 w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm" />
              </div>
            </div>
          )}
        </div>
        <button type="submit" disabled={saving} className="rounded-[var(--radius-button)] bg-[var(--color-orange)] px-4 py-2 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-orange-hover)]">
          {saving ? "Saving..." : "Save changes"}
        </button>
      </form>

      <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-base font-bold text-[var(--color-navy)]">Restricted documents (PDF, JPG, PNG · max 5 MB)</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {documents.length === 0 && <li className="text-[var(--color-ink-muted)]">No documents uploaded yet.</li>}
          {documents.map((d) => (
            <li key={d.id} className="flex items-center justify-between rounded-[var(--radius-input)] bg-[var(--color-surface)] px-3 py-2">
              <span className="flex items-center gap-2 font-medium">
                <FilePdf size={18} weight="bold" className="text-[var(--color-steel)]" aria-hidden="true" />
                {labelEnum(d.docType)}: {d.originalFilename}
              </span>
              <a href={`/api/documents/${d.id}`} target="_blank" rel="noreferrer" className="font-semibold text-[var(--color-steel)] hover:underline">Open</a>
            </li>
          ))}
        </ul>
        <form onSubmit={uploadDoc} className="mt-4 flex flex-wrap items-end gap-3 border-t border-[var(--color-border)] pt-4">
          <div>
            <label htmlFor="dType" className="block text-xs font-bold">Document type</label>
            <select id="dType" value={docType} onChange={(e) => setDocType(e.target.value)} className="mt-1 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-sm">
              <option value="INVOICE">Invoice</option>
              <option value="CUSTOMS">Customs papers</option>
              <option value="PROOF_OF_DELIVERY">Proof of delivery</option>
            </select>
          </div>
          <div>
            <label htmlFor="dFile" className="block text-xs font-bold">File</label>
            <input id="dFile" name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" required className="mt-1 text-sm" />
          </div>
          <button type="submit" disabled={uploading} className="rounded-[var(--radius-button)] border border-[var(--color-navy)] px-4 py-2 text-sm font-bold text-[var(--color-navy)] hover:bg-[var(--color-surface)]">
            {uploading ? "Uploading..." : "Upload document"}
          </button>
        </form>
      </section>
    </div>
  );
}
