import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { dateLabel, pageNumber, statusLabel } from "@/lib/admin-display";
import { money } from "@/lib/money";
import { Pagination, listSize } from "@/components/admin-list";

export default async function CustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const page = pageNumber((await searchParams).page);
  const [customer, paid] = await Promise.all([
    db.customer.findUnique({ where: { id }, include: { orders: { take: listSize + 1, skip: (page - 1) * listSize, orderBy: { createdAt: "desc" } } } }),
    db.order.aggregate({ where: { customerId: id, payment: { status: "PAID" } }, _sum: { total: true } }),
  ]);
  if (!customer) notFound();
  return <><Link className="text-link" href="/admin/customers">All customers</Link><h1 className="admin-title">{customer.name}</h1>
    <p>{customer.email} · {customer.phone}</p><p>Total paid · {money(paid._sum.total ?? 0)}</p><h3>Order history</h3>
    <div className="table-scroll"><table><thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead>
      <tbody>{customer.orders.slice(0, listSize).map(order => <tr key={order.id}><td><Link className="text-link" href={"/admin/orders/" + order.id}>{order.number}</Link></td>
        <td>{dateLabel(order.createdAt)}</td><td>{statusLabel(order.status)}</td><td>{money(order.total)}</td></tr>)}</tbody></table></div>
    <Pagination page={page} more={customer.orders.length > listSize} path={"/admin/customers/" + id}/>
  </>;
}

