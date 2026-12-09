"use client";

import { useActionState } from "react";
import { adminLogin } from "@/actions/auth";
import { Button } from "./ui/button";

export function AdminLogin() {
  const [state, action, pending] = useActionState(adminLogin, { message: "" });
  return <form action={action} className="stack">
    <label>Email<input type="email" name="email" autoComplete="username" maxLength={254} required/></label>
    <label>Password<input type="password" name="password" autoComplete="current-password" maxLength={72} required/></label>
    {state.message && <p className="error" role="alert">{state.message}</p>}
    <Button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
  </form>;
}

