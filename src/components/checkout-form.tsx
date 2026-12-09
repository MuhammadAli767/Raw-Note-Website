"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { contactSchema, type CheckoutContact } from "@/lib/commerce-types";
import { money } from "@/lib/money";
import { proofMaxBytes } from "@/lib/proof";
import { Button } from "./ui/button";
import { useCart } from "./cart-context";

type Config = { cod: boolean; bank: null | { name: string; title: string; account: string | null; iban: string | null; instructions: string | null } };
type Quote = { checkoutHash: string; subtotal: number; delivery: number; total: number;
  items: { variantId: string; productName: string; sizeMl: number; quantity: number; unitPrice: number; sample: boolean }[] };

export function CheckoutForm({ config }: { config: Config }) {
  const router = useRouter();
  const cart = useCart();
  const lineData = JSON.stringify(cart.items.map(({ variantId, quantity }) => ({ variantId, quantity })));
  const [requestKey, setRequestKey] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<CheckoutContact["method"]>(config.cod ? "COD" : "BANK_TRANSFER");
  const [refresh, setRefresh] = useState(0);
  const [proof, setProof] = useState<File | null>(null);
  const { register, handleSubmit, setError: setFieldError, formState } = useForm<CheckoutContact>({
    defaultValues: { name: "", email: "", phone: "", city: "", address: "", notes: "", reference: "", method: paymentMethod },
  });

  useEffect(() => {
    try {
      const persisted = JSON.parse(sessionStorage.getItem("raw-note-order-request") || "null");
      if (persisted?.lines === lineData && typeof persisted.key === "string") {
        setRequestKey(persisted.key);
        return;
      }
      const key = crypto.randomUUID();
      sessionStorage.setItem("raw-note-order-request", JSON.stringify({ lines: lineData, key }));
      setRequestKey(key);
    } catch { setRequestKey(crypto.randomUUID()); }
  }, [lineData]);

  useEffect(() => {
    if (!cart.ready || lineData === "[]") return;
    const controller = new AbortController();
    setQuote(null);
    setQuoteError("");
    fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: lineData, signal: controller.signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        setQuote(result);
      })
      .catch((error: Error) => { if (!controller.signal.aborted) setQuoteError(error.message || "Could not load your order total."); });
    return () => controller.abort();
  }, [cart.ready, lineData, refresh]);

  async function placeOrder(fields: CheckoutContact) {
    if (!quote || !requestKey) return;
    setError("");
    const contact = contactSchema.safeParse(fields);
    if (!contact.success) {
      for (const issue of contact.error.issues) {
        const field = issue.path[0] as keyof CheckoutContact;
        if (field) setFieldError(field, { message: issue.message });
      }
      return;
    }
    if (proof && proof.size > proofMaxBytes) { setError("Payment proof must be 1.5 MB or smaller."); return; }
    const body = new FormData();
    body.set("order", JSON.stringify({ requestKey, checkoutHash: quote.checkoutHash, lines: JSON.parse(lineData), contact: contact.data }));
    if (proof && contact.data.method === "BANK_TRANSFER") body.set("proof", proof);
    try {
      const response = await fetch("/api/checkout", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Order could not be placed.");
        if (response.status === 409) setRefresh(value => value + 1);
        return;
      }
      try { sessionStorage.removeItem("raw-note-order-request"); } catch { /* Order was saved. */ }
      cart.clear();
      router.replace("/order/" + data.receipt);
    } catch { setError("The connection was interrupted. Try again to recover the same order."); }
  }

  const errorList = (errors: FieldErrors<CheckoutContact>) =>
    Object.entries(errors).map(([field, problem]) => <li key={field}>{problem.message}</li>);

  if (!cart.ready) return <p role="status">Loading your bag…</p>;
  if (!cart.items.length) return <Link className="text-link" href="/collection">Your bag is empty. Explore the collection.</Link>;
  if (!config.cod && !config.bank) return <p className="notice">Checkout is closed until a payment method is available.</p>;
  return <form className="commerce" onSubmit={handleSubmit(placeOrder)}>
    <section className="panel stack">
      <h3>Delivery details</h3>
      <div className="field-grid">
        <label>Full name<input autoComplete="name" maxLength={100} required {...register("name")}/></label>
        <label>Phone<input type="tel" autoComplete="tel" maxLength={25} required {...register("phone")}/></label>
        <label>Email<input type="email" autoComplete="email" maxLength={254} required {...register("email")}/></label>
        <label>City<input autoComplete="address-level2" maxLength={100} required {...register("city")}/></label>
        <label className="field-full">Delivery address<textarea autoComplete="street-address" rows={3} maxLength={400} required {...register("address")}/></label>
        <label className="field-full">Order notes (optional)<textarea rows={2} maxLength={1000} {...register("notes")}/></label>
      </div>
      <fieldset className="stack"><legend><h3>Payment</h3></legend>
        <label>Method<select {...register("method", { onChange: event => setPaymentMethod(event.target.value) })}>
          {config.cod && <option value="COD">Cash on Delivery</option>}
          {config.bank && <option value="BANK_TRANSFER">Bank Transfer</option>}
        </select></label>
        {config.bank && paymentMethod === "BANK_TRANSFER" && <>
          <div className="notice stack"><div>{config.bank.name} · {config.bank.title}</div>
            {config.bank.account && <div>Account {config.bank.account}</div>}
            {config.bank.iban && <div>IBAN {config.bank.iban}</div>}
            {config.bank.instructions && <div>{config.bank.instructions}</div>}
          </div>
          <label>Transaction reference<input required maxLength={120} {...register("reference")}/></label>
          <label>Payment proof (optional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setProof(event.target.files?.[0] ?? null)}/><small>JPEG, PNG or WebP up to 1.5 MB</small></label>
        </>}
      </fieldset>
      {error && <p role="alert" className="error">{error}</p>}
      {Object.keys(formState.errors).length > 0 && <ul role="alert" className="error">{errorList(formState.errors)}</ul>}
    </section>
    <aside className="panel stack"><h3>Order summary</h3>
      {quoteError && <p role="alert" className="error">{quoteError} <Link href="/cart" className="text-link">Review your bag</Link></p>}
      {!quoteError && !quote && <p role="status">Checking stock and price…</p>}
      {quote?.items.some(item => item.sample) && <p className="notice">This order contains demo products.</p>}
      {quote?.items.map(item => <div className="split" key={item.variantId}><span>{item.productName} · {item.sizeMl} ml × {item.quantity}</span><span>{money(item.unitPrice * item.quantity)}</span></div>)}
      {quote && <>
        <div className="split"><span>Subtotal</span><span>{money(quote.subtotal)}</span></div>
        <div className="split"><span>Delivery</span><span>{money(quote.delivery)}</span></div>
        <div className="split total"><span>Total</span><span>{money(quote.total)}</span></div>
      </>}
      <Button disabled={!quote || !requestKey || formState.isSubmitting} type="submit">{formState.isSubmitting ? "Placing order…" : "Place Order"}</Button>
    </aside>
  </form>;
}

