import { prisma } from "./prisma";

const ACTIVE_SHIPMENT_STATUSES = [
  "CREATED",
  "ASSIGNED",
  "PICKED_UP",
  "IN_TRANSIT",
  "AT_BORDER",
  "AWAITING_CLEARANCE",
  "CLEARED",
] as const;

export async function syncTruckStatus(truckId: string | null | undefined) {
  if (!truckId) return;
  const truck = await prisma.truck.findUnique({ where: { id: truckId } });
  if (!truck || truck.status === "MAINTENANCE") return;

  const activeCount = await prisma.shipment.count({
    where: {
      truckId,
      currentStatus: { in: [...ACTIVE_SHIPMENT_STATUSES] },
    },
  });

  const nextStatus = activeCount > 0 ? "IN_TRANSIT" : "AVAILABLE";
  if (truck.status !== nextStatus) {
    await prisma.truck.update({
      where: { id: truckId },
      data: { status: nextStatus },
    });
  }
}
