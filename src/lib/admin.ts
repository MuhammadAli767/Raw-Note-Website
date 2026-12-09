import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "./db";

export async function currentAdmin() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;
  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, role: true } });
  return user?.role === "ADMIN" ? user : null;
}

export async function requireAdmin() {
  const user = await currentAdmin();
  if (!user) redirect("/admin/login");
  return user;
}

