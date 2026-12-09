"use client";

import Link from "next/link";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { money, deliveryCharge } from "@/lib/money";
import { quantityLimit } from "@/lib/commerce-types";
import { useCart } from "./cart-context";
import { Button } from "./ui/button";

export function Bag({ fee, threshold }: { fee: number; threshold: number | null }) {
  const cart = useCart();
  if (!cart.ready) return <p role="status">Loading your bag…</p>;
  if (!cart.items.length) return <div className="panel stack"><h2>Your bag is empty.</h2><div><Button asChild><Link href="/collection">Explore Collection</Link></Button></div></div>;
  let subtotal = 0;
  const lines = cart.items.flatMap(item => {
    const variant = item.product.variants.find(entry => entry.id === item.variantId);
    if (!variant) return [];
    subtotal += variant.price * item.quantity;
    return [{ item, variant }];
  });
  const delivery = deliveryCharge(subtotal, fee, threshold);
  return <div className="commerce">
    <section aria-label="Bag contents">{lines.map(({ item, variant }) => <div className="cart-line stack" key={variant.id}>
      <div className="split"><div className="row">
        <Link className="cart-image" href={"/product/" + item.product.slug} aria-label={item.product.name}>{item.product.image &&
          <Image src={item.product.image} alt="" fill sizes="82px"/>}</Link>
        <div><h3><Link href={"/product/" + item.product.slug}>{item.product.name}</Link></h3><small>{money(variant.price)} each</small></div>
      </div><strong>{money(variant.price * item.quantity)}</strong></div>
      <div className="row">
        <label>Bottle size<select aria-label={"Bottle size for " + item.product.name} value={variant.id} onChange={event => cart.change(variant.id, event.target.value)}>
          {item.product.variants.map(size => {
            const combined = item.quantity + (size.id === variant.id ? 0 : cart.items.find(line => line.variantId === size.id)?.quantity ?? 0);
            return <option disabled={combined > Math.min(quantityLimit, size.stock)} value={size.id} key={size.id}>{size.sizeMl} ml</option>;
          })}
        </select></label>
        <label>Quantity<select aria-label={"Quantity for " + item.product.name} value={item.quantity} onChange={event => cart.update(variant.id, Number(event.target.value))}>
          {Array.from({ length: Math.max(item.quantity, Math.min(quantityLimit, variant.stock)) }, (_, n) => <option key={n+1}>{n+1}</option>)}
        </select></label>
        <Button type="button" variant="quiet" onClick={() => cart.remove(variant.id)} aria-label={"Remove " + item.product.name + " " + variant.sizeMl + " ml"}><Trash2 size={17}/></Button>
      </div>
    </div>)}</section>
    <aside className="panel stack"><h3>Order summary</h3>
      {lines.some(({ item }) => item.product.sample) && <small>Sample catalogue prices.</small>}
      <div className="split"><span>Subtotal</span><span>{money(subtotal)}</span></div>
      <div className="split"><span>Delivery</span><span>{money(delivery)}</span></div>
      <div className="split total"><span>Estimated total</span><span>{money(subtotal + delivery)}</span></div>
      <Button asChild><Link href="/checkout">Continue to Checkout</Link></Button>
    </aside>
  </div>;
}

