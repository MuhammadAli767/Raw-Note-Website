"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag } from "lucide-react";
import { useCart } from "./cart-context";

const links = [["/", "Home"], ["/collection", "Collection"], ["/about", "Our Story"], ["/contact", "Contact"]];

export function StoreHeader({ name, announcement }: { name: string; announcement: string }) {
  const pathname = usePathname();
  const { items } = useCart();
  const count = items.reduce((total, item) => total + item.quantity, 0);
  const nav = links.map(([url, label]) => <Link key={url} href={url} aria-current={pathname === url ? "page" : undefined}
    onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")}>{label}</Link>);

  return <>
    <a className="skip" href="#main">Skip to content</a>
    {announcement && <div className="announcement">{announcement}</div>}
    <header className="header">
      <div className="wrap header-inner">
        <Link className="wordmark" href="/" aria-label={name + " home"}>{name}</Link>
        <nav className="nav" aria-label="Main navigation">{nav}</nav>
        <div className="header-tools">
          <Link href="/collection#search" aria-label="Search fragrances"><Search size={19} strokeWidth={1.45}/></Link>
          <Link href="/cart" aria-label={"Shopping bag, " + count + " items"}><ShoppingBag size={19} strokeWidth={1.45}/>{count > 0 && <span>{count}</span>}</Link>
          <details className="mobile-menu"><summary aria-label="Menu"><Menu size={21} strokeWidth={1.45}/></summary>
            <nav aria-label="Mobile navigation">{nav}</nav>
          </details>
        </div>
      </div>
    </header>
  </>;
}

