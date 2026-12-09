import Link from "next/link";
import { OrderStatus, PaymentStatus, type Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { dateLabel, pageNumber, statusLabel } from "@/lib/admin-display";
import { money } from "@/lib/money";
import { Pagination, listSize } from "@/components/admin-list";
import { Button } from "@/components/ui/button";

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const search = await searchParams;
  const page = pageNumber(search.page);
  const q = typeof search.q === "string" ? search.q.trim().slice(0, 100) : "";
  const status = Object.values(OrderStatus).find(item => item === search.status);
  const payment = Object.values(PaymentStatus).find(item => item === search.payment);
  const where: Prisma.OrderWhereInput = {
    status, payment: payment ? { status: payment } : undefined,
    OR: q ? [{ number: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } },
      { customerEmail: { contains: q, mode: "insensitive" } }, { customerPhone: { contains: q } }] : undefined,
  };
  const orders = await db.order.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: { payment: { select: { method: true, status: true } } }, take: listSize + 1, skip: (page - 1) * listSize });
  return <><h1 className="admin-title">Orders</h1>
    <form className="row" action="/admin/orders">
      <label>Search<input type="search" name="q" defaultValue={q} placeholder="Order, name, email or phone"/></label>
      <label>Order status<select name="status" defaultValue={status ?? ""}><option value="">All statuses</option>
        {Object.values(OrderStatus).map(item => <option key={item} value={item}>{statusLabel(item)}</option>)}</select></label>
      <label>Payment status<select name="payment" defaultValue={payment ?? ""}><option value="">All payments</option>
        {Object.values(PaymentStatus).map(item => <option key={item} value={item}>{statusLabel(item)}</option>)}</select></label>
      <Button type="submit">Search</Button>
    </form>
    {orders.length ? <div className="table-scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Order status</th><th>Payment</th><th>Date</th></tr></thead>
      <tbody>{orders.slice(0, listSize).map(order => <tr key={order.id}><td><Link className="text-link" href={"/admin/orders/" + order.id}>{order.number}</Link></td>
        <td>{order.customerName}</td><td>{money(order.total)}</td><td>{statusLabel(order.status)}</td>
        <td>{order.payment ? statusLabel(order.payment.status) : "—"}</td><td>{dateLabel(order.createdAt)}</td></tr>)}</tbody>
    </table></div> : <p className="muted">No orders match these filters.</p>}
    <Pagination page={page} more={orders.length > listSize} path="/admin/orders" query={{ q, status: status ?? "", payment: payment ?? "" }}/>
  </>;
}

