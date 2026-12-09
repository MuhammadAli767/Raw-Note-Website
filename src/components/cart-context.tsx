"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { storedLine, quantityLimit, type CartProduct, type StoredLine } from "@/lib/commerce-types";

const storageKey = "raw-note-cart-v1";
type Cart = {
  items: StoredLine[];
  ready: boolean;
  add: (product: CartProduct, variantId: string, quantity: number) => boolean;
  update: (variantId: string, quantity: number) => void;
  change: (variantId: string, replacement: string) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};
const CartContext = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<StoredLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = z.array(storedLine).max(30).safeParse(JSON.parse(localStorage.getItem(storageKey) ?? "[]"));
      if (stored.success) {
        const seen = new Set<string>();
        setItems(stored.data.filter(line => {
          if (seen.has(line.variantId) || !line.product.variants.some(variant => variant.id === line.variantId)) return false;
          seen.add(line.variantId);
          return true;
        }));
      }
    } catch { /* A blocked or corrupt storage entry starts an empty bag. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storageKey, JSON.stringify(items)); } catch { /* The bag remains usable in this tab. */ }
  }, [items, ready]);

  function add(product: CartProduct, variantId: string, quantity: number) {
    if (!ready) return false;
    const variant = product.variants.find(item => item.id === variantId);
    if (!variant) return false;
    const previous = items.find(item => item.variantId === variantId);
    const total = (previous?.quantity ?? 0) + quantity;
    if (total > Math.min(quantityLimit, variant.stock) || (!previous && items.length >= 30)) return false;
    setItems(current => previous ? current.map(item => item.variantId === variantId ? { product, variantId, quantity: total } : item) :
      [...current, { product, variantId, quantity }]);
    return true;
  }

  function update(variantId: string, quantity: number) {
    setItems(current => current.map(item => {
      if (item.variantId !== variantId) return item;
      const stock = item.product.variants.find(variant => variant.id === variantId)?.stock ?? 0;
      return { ...item, quantity: Math.max(1, Math.min(quantityLimit, stock, quantity)) };
    }));
  }

  function change(variantId: string, replacement: string) {
    if (variantId === replacement) return;
    setItems(current => {
      const line = current.find(item => item.variantId === variantId);
      const target = line?.product.variants.find(variant => variant.id === replacement);
      if (!line || !target?.stock) return current;
      const existing = current.find(item => item.variantId === replacement);
      const quantity = line.quantity + (existing?.quantity ?? 0);
      if (quantity > Math.min(target.stock, quantityLimit)) return current;
      return [...current.filter(item => item.variantId !== variantId && item.variantId !== replacement), { ...line, variantId: replacement, quantity }];
    });
  }

  function remove(variantId: string) { setItems(current => current.filter(item => item.variantId !== variantId)); }

  return <CartContext.Provider value={{ items, ready, add, update, change, remove, clear: () => setItems([]) }}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("Use the shopping bag inside CartProvider.");
  return cart;
}

