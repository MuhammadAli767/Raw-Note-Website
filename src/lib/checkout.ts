import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";
import { cartLines, maxOrderMinor, type CheckoutContact } from "./commerce-types";
import { bankAvailable } from "./store";
import { deliveryCharge } from "./money";

type Lines = z.infer<typeof cartLines>;
type DbView = Pick<Prisma.TransactionClient, "productVariant" | "storeSettings">;
type Proof = { type: string; bytes: Uint8Array<ArrayBuffer> };

export class CheckoutError extends Error {}

function digest(input: unknown) {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

function normalized(lines: Lines) {
  return [...lines].sort((a,b) => a.variantId.localeCompare(b.variantId));
}

export async function quote(lines: Lines, source: DbView = db) {
  lines = normalized(lines);
  const [variants, settings] = await Promise.all([
    source.productVariant.findMany({ where: { id: { in: lines.map(line => line.variantId) } },
      include: { product: { select: { id: true, status: true, name: true, sample: true } } } }),
    source.storeSettings.findUnique({ where: { id: 1 } }),
  ]);
  const items = lines.map(line => {
    const variant = variants.find(item => item.id === line.variantId);
    if (!variant || !variant.active || variant.product.status !== "ACTIVE") {
      throw new CheckoutError("A fragrance in your bag is no longer available.");
    }
    if (variant.stock < line.quantity) throw new CheckoutError("The requested quantity of " + variant.product.name + " is no longer available.");
    return {
      variantId: variant.id, quantity: line.quantity, productName: variant.product.name, sample: variant.product.sample,
      sizeMl: variant.sizeMl, sku: variant.sku, unitPrice: variant.price,
    };
  });
  const subtotal = items.reduce((amount, line) => amount + line.quantity * line.unitPrice, 0);
  const delivery = deliveryCharge(subtotal, settings?.deliveryFee ?? 0, settings?.freeDeliveryAt ?? null);
  const total = subtotal + delivery;
  if (total > maxOrderMinor) throw new CheckoutError("This order exceeds the maximum total. Please reduce the quantity.");
  const checkoutHash = digest({ items, subtotal, delivery, total });
  return { items, subtotal, delivery, total, checkoutHash, settings };
}

export async function createOrder(input: {
  requestKey: string; checkoutHash: string; lines: Lines; contact: CheckoutContact; proof?: Proof;
}) {
  const { contact, requestKey, checkoutHash, lines, proof } = input;
  const proofHash = proof ? createHash("sha256").update(proof.bytes).digest("hex") : null;
  const requestHash = digest({ checkoutHash, lines: normalized(lines), contact, proofHash });
  return db.$transaction(async tx => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${requestKey}))`;
    const existing = await tx.order.findUnique({ where: { requestKey }, select: { id: true, number: true, requestHash: true, total: true } });
    if (existing) {
      if (existing.requestHash !== requestHash) throw new CheckoutError("This checkout was already submitted. Open the bag to start a new order.");
      return { id: existing.id, number: existing.number, total: existing.total, created: false };
    }
    const current = await quote(lines, tx);
    if (current.checkoutHash !== checkoutHash) throw new CheckoutError("The order total or items changed. Review the updated checkout and try again.");
    const settings = current.settings;
    if (contact.method === "COD" && settings?.codEnabled === false) throw new CheckoutError("Cash on Delivery is currently unavailable.");
    if (contact.method === "BANK_TRANSFER" && (!settings || !bankAvailable(settings))) throw new CheckoutError("Bank transfer is currently unavailable.");
    const customer = await tx.customer.upsert({ where: { email: contact.email },
      update: { name: contact.name, phone: contact.phone }, create: { name: contact.name, email: contact.email, phone: contact.phone } });
    const address = await tx.address.create({ data: { customerId: customer.id, city: contact.city, line: contact.address } });
    const number = "RN-" + randomBytes(7).toString("hex").toUpperCase();
    const order = await tx.order.create({
      data: {
        number, requestKey, requestHash, customerId: customer.id, addressId: address.id,
        customerName: contact.name, customerEmail: contact.email, customerPhone: contact.phone,
        notes: contact.notes || null, subtotal: current.subtotal, delivery: current.delivery, total: current.total,
        items: { createMany: { data: current.items.map(({ sample: _sample, ...item }) => item) } },
        payment: { create: {
          method: contact.method, status: contact.method === "BANK_TRANSFER" ? "AWAITING_VERIFICATION" : "PENDING",
          reference: contact.method === "BANK_TRANSFER" ? contact.reference : null, proof: proof?.bytes, proofType: proof?.type,
        } },
      },
    });
    for (const item of current.items) {
      const updated = await tx.productVariant.updateMany({
        where: { id: item.variantId, active: true, product: { status: "ACTIVE" }, stock: { gte: item.quantity }, price: item.unitPrice },
        data: { stock: { decrement: item.quantity } },
      });
      if (updated.count !== 1) throw new CheckoutError("A fragrance changed during checkout. Refresh the bag and try again.");
      await tx.inventoryTransaction.create({ data: {
        variantId: item.variantId, orderId: order.id, kind: "ORDER", delta: -item.quantity, reason: "Order " + order.number,
      } });
    }
    return { id: order.id, number: order.number, total: order.total, created: true };
  }, { timeout: 12_000, maxWait: 5_000 });
}

