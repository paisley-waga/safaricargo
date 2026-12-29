import { redirect } from "next/navigation";
import { connection } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { getSessionCookie } from "./session";

export async function getCurrentUser() {
  await connection();
  const session = await getSessionCookie();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!user || !user.isActive || user.role !== session.role) return null;
  return user;
}

export async function requireRole(role: UserRole) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) {
    redirect(user.role === "ADMIN" ? "/admin" : "/driver");
  }
  return user;
}
