"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { money } from "@/lib/money";
import { quantityLimit, type CartProduct } from "@/lib/commerce-types";
import { Button } from "./ui/button";
import { useCart } from "./cart-context";

export function ProductPurchase({ product }: { product: CartProduct }) {
  const [selected, setSelected] = useState(product.variants.find(variant => variant.stock > 0)?.id ?? product.variants[0]?.id);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const cart = useCart();
  const router = useRouter();
  const variant = product.variants.find(item => item.id === selected);
  const available = Math.min(quantityLimit, variant?.stock ?? 0);
  function add(buy: boolean) {
    if (!variant) return;
    const added = cart.add(product, variant.id, quantity);
    setError(!added);
    setMessage(added ? "Added to your bag." : "Your bag has reached the stock or quantity limit for this size.");
    if (added && buy) router.push("/checkout");
  }
  if (!variant) return <p className="notice">This fragrance is currently unavailable.</p>;
  return <section className="stack" aria-label="Purchase options">
    <div><strong>{money(variant.price)}</strong> <small>· SKU {variant.sku}</small></div>
    <p className="eyebrow" id="bottle-size">Bottle size</p>
    <div className="row" role="group" aria-labelledby="bottle-size">{product.variants.map(item => <button type="button"
      className="option" aria-pressed={selected === item.id} key={item.id}
      onClick={() => { setSelected(item.id); setQuantity(1); setMessage(""); }}>
      {item.sizeMl} ml
    </button>)}</div>
    <div className="row">
      <label>Quantity<select aria-label="Quantity" value={quantity} onChange={event => setQuantity(Number(event.target.value))} disabled={!available}>
        {Array.from({ length: Math.max(1, available) }, (_, n) => <option key={n+1}>{n+1}</option>)}
      </select></label>
      <p className="muted">{variant.stock > 0 ? variant.stock + " in stock" : "Out of stock"}</p>
    </div>
    <div className="row">
      <Button disabled={!available || !cart.ready} onClick={() => add(false)}><ShoppingBag size={16}/> Add to Bag</Button>
      <Button variant="outline" disabled={!available || !cart.ready} onClick={() => add(true)}>Buy Now</Button>
    </div>
    {message && <p className={error ? "error" : "muted"} role="status">{message} {!error && <Link className="text-link" href="/cart">View bag</Link>}</p>}
  </section>;
}

