"use server";

import { OrderStatus, PaymentStatus } from "@prisma/client";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { orderTransitions } from "@/lib/order-status";
import { paymentEmail, sendNotice, statusEmail } from "@/lib/email";

type Result = { error?: string; message?: string };


function refresh(id: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/orders/" + id);
  revalidatePath("/admin/inventory");
}

export async function setOrderStatus(id: string, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const desired = z.enum(OrderStatus).safeParse(form.get("status"));
  if (!desired.success) return { error: "Choose an order status." };
  try {
    const order = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT 1 FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
      const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { items: true, payment: true } });
      if (!orderTransitions[order.status].includes(desired.data)) throw new Error("This order cannot move to that status.");
      if (desired.data === "CANCELLED" && order.payment?.status === "PAID") throw new Error("Record the completed refund before cancelling this paid order.");
      if (desired.data !== "CANCELLED" && order.payment?.method === "BANK_TRANSFER" && order.payment.status !== "PAID") {
        throw new Error("Verify the bank transfer before confirming this order.");
      }
      await tx.order.update({ where: { id }, data: { status: desired.data } });
      if (desired.data === "CANCELLED") {
        if (order.payment && ["PENDING","AWAITING_VERIFICATION"].includes(order.payment.status)) {
          await tx.payment.update({ where: { orderId: id }, data: { status: "FAILED" } });
        }
        const items = [...order.items].sort((a,b) => a.variantId.localeCompare(b.variantId));
        for (const item of items) {
          await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
          await tx.inventoryTransaction.create({ data: {
            variantId: item.variantId, orderId: id, delta: item.quantity, kind: "RESTOCK", reason: "Cancellation of " + order.number,
          } });
        }
      }
      return order;
    });
    await sendNotice(order.customerEmail, "RAW NOTE order update", statusEmail(order.number, desired.data.replaceAll("_", " ")));
  } catch (error) {
    return { error: error instanceof Error && !("code" in error) ? error.message : "Could not update this order." };
  }
  refresh(id);
  return { message: "Order status updated." };
}

export async function setPaymentStatus(id: string, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  const desired = z.enum(PaymentStatus).safeParse(form.get("status"));
  if (!desired.success) return { error: "Choose a payment status." };
  try {
    const order = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT 1 FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
      const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { payment: true } });
      const payment = order.payment;
      if (!payment || payment.method === "ONLINE" || order.status === "CANCELLED") throw new Error("This payment cannot be changed here.");
      const refund = payment.status === "PAID" && desired.data === "REFUNDED";
      const verify = payment.method === "BANK_TRANSFER" && payment.status === "AWAITING_VERIFICATION" &&
        (desired.data === "PAID" || desired.data === "FAILED");
      const cod = payment.method === "COD" && payment.status === "PENDING" && order.status === "DELIVERED" && desired.data === "PAID";
      if (!refund && !verify && !cod) throw new Error("That payment transition is unavailable.");
      await tx.payment.update({ where: { orderId: id }, data: { status: desired.data, verifiedAt: desired.data === "PAID" ? new Date() : payment.verifiedAt } });
      return order;
    });
    await sendNotice(order.customerEmail, "RAW NOTE payment update", paymentEmail(order.number, desired.data.replaceAll("_", " ")));
  } catch (error) {
    return { error: error instanceof Error && !("code" in error) ? error.message : "Could not update this payment." };
  }
  refresh(id);
  return { message: "Payment status updated." };
}


