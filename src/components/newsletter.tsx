"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { subscribe } from "@/actions/newsletter";
import { Button } from "./ui/button";

export function Newsletter() {
  const [state, action, pending] = useActionState(subscribe, { message: "", error: false });
  return <section className="stack" id="newsletter">
    <h3>Notes from RAW NOTE</h3>
    <form action={action} className="sub-form">
      <input name="email" type="email" autoComplete="email" aria-label="Newsletter email" placeholder="Your email address" required maxLength={254}/>
      <Button aria-label="Subscribe" disabled={pending}><ArrowRight size={17}/></Button>
    </form>
    {state.message && <p role="status" className={state.error ? "error" : "muted"}>{state.message}</p>}
  </section>;
}

