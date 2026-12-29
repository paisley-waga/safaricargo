import crypto from "node:crypto";

const TRACKING_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const BORDER_ONLY_STATUSES = new Set(["AT_BORDER", "AWAITING_CLEARANCE", "CLEARED"]);

export function generateTrackingCode(year = new Date().getFullYear()): string {
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += TRACKING_ALPHABET[bytes[i] % TRACKING_ALPHABET.length];
  }
  return `SC-${year}-${suffix}`;
}

export function normalizeEastAfricanPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (!cleaned) return null;
  if (/^0[17]\d{8}$/.test(cleaned)) return `+254${cleaned.slice(1)}`;
  if (/^\+(254|256|255|250|257|211)\d{8,9}$/.test(cleaned)) return cleaned;
  if (/^(254|256|255|250|257|211)\d{8,9}$/.test(cleaned)) return `+${cleaned}`;
  return null;
}

export function isStatusAllowedForShipment(status: string, borderPoint: string | null | undefined): boolean {
  if (BORDER_ONLY_STATUSES.has(status)) {
    return Boolean(borderPoint && borderPoint.trim().length > 0);
  }
  return true;
}

export function getValidNextDriverStatuses(
  currentStatus: string,
  borderPoint: string | null | undefined
): string[] {
  const isCrossBorder = Boolean(borderPoint && borderPoint.trim().length > 0);
  const flow = isCrossBorder
    ? ["CREATED", "ASSIGNED", "PICKED_UP", "IN_TRANSIT", "AT_BORDER", "AWAITING_CLEARANCE", "CLEARED", "DELIVERED"]
    : ["CREATED", "ASSIGNED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"];

  const idx = flow.indexOf(currentStatus);
  if (idx === -1 || currentStatus === "DELIVERED" || currentStatus === "CANCELLED") {
    return [];
  }
  // Offer only the immediate next valid step (plus allow skipping AWAITING_CLEARANCE directly to CLEARED at border)
  const next: string[] = [];
  if (idx + 1 < flow.length) next.push(flow[idx + 1]);
  if (currentStatus === "AT_BORDER" && flow.includes("CLEARED")) {
    next.push("CLEARED");
  }
  return next;
}
