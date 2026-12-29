import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  if (!user || !user.isActive) return null;
  return user;
}

export async function requireRole(allowedRole: "ADMIN" | "DRIVER") {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== allowedRole) {
    redirect(user.role === "ADMIN" ? "/admin" : "/driver");
  }
  return user;
}
