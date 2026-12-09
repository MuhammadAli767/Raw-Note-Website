import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { money } from "@/lib/money";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Order Received", robots: { index: false, follow: false } };

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/.test(id)) notFound();
  const order = await db.order.findUnique({ where: { id }, select: { number: true, total: true, status: true, payment: { select: { method: true, status: true } } } });
  if (!order) notFound();
  const status = order.payment?.status.toLowerCase().replaceAll("_", " ");
  return <div className="wrap page-space stack"><p className="eyebrow">{order.number}</p><h1>Order received.</h1>
    <p className="lede">Thank you for choosing RAW NOTE. Save your order number for any questions about your purchase.</p>
    <div><strong>{money(order.total)}</strong>{status && <p className="muted">Payment: {status}</p>}</div>
    <div><Button asChild variant="outline"><Link href="/collection">Back to the collection</Link></Button></div>
  </div>;
}

