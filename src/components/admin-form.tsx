"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "./ui/button";

type Result = { error?: string; message?: string };
export type AdminAction = (previous: Result, data: FormData) => Promise<Result>;

export function AdminForm({ action, children, text = "Save changes" }: { action: AdminAction; children: ReactNode; text?: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  return <form className="panel stack" action={formAction}>
    {children}
    {state.error && <p role="alert" className="error">{state.error}</p>}
    {state.message && <p role="status" className="notice">{state.message}</p>}
    <div><Button type="submit" disabled={pending}>{pending ? "Saving…" : text}</Button></div>
  </form>;
}

