import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { dateLabel, statusLabel } from "@/lib/admin-display";
import { money } from "@/lib/money";

export default async function AdminDashboard() {
  await requireAdmin();
  const [orders, revenue, pending, complete, customers, lowStock, recent] = await Promise.all([
    db.order.count(),
    db.order.aggregate({ where: { payment: { status: "PAID" } }, _sum: { total: true } }),
    db.order.count({ where: { status: "PENDING" } }),
    db.order.count({ where: { status: "DELIVERED" } }),
    db.customer.count(),
    db.productVariant.count({ where: { active: true, stock: { lte: 5 }, product: { status: "ACTIVE" } } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const metrics = [["Total orders", orders], ["Paid revenue", money(revenue._sum.total ?? 0)], ["Pending orders", pending],
    ["Delivered orders", complete], ["Customers", customers], ["Low-stock variants", lowStock]];
  return <>
    <h1 className="admin-title">Store overview</h1>
    <div className="metrics">{metrics.map(([label, value]) => <div className="panel" key={label}><span className="muted">{label}</span><strong>{value}</strong></div>)}</div>
    <h3>Recent orders</h3>
    {recent.length ? <div className="table-scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Total</th><th>Date</th></tr></thead>
      <tbody>{recent.map(order => <tr key={order.id}><td><Link className="text-link" href={"/admin/orders/" + order.id}>{order.number}</Link></td>
        <td>{order.customerName}</td><td>{statusLabel(order.status)}</td><td>{money(order.total)}</td><td>{dateLabel(order.createdAt)}</td></tr>)}</tbody>
    </table></div> : <p className="muted">No orders yet.</p>}
  </>;
}

