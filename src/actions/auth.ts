"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export async function adminLogin(_: { message: string }, form: FormData) {
  try {
    await signIn("credentials", {
      email: form.get("email"), password: form.get("password"), redirectTo: "/admin",
    });
  } catch (error) {
    if (error instanceof AuthError) return { message: "Sign-in failed. Check your credentials or try again in a few minutes." };
    throw error;
  }
  return { message: "" };
}

export async function adminLogout() {
  await signOut({ redirectTo: "/admin/login" });
}

