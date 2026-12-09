import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { dateLabel, statusLabel } from "@/lib/admin-display";
import { orderTransitions } from "@/lib/order-status";
import { money } from "@/lib/money";
import { AdminForm } from "@/components/admin-form";
import { setOrderStatus, setPaymentStatus } from "@/actions/admin-orders";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: {
    items: true, address: true,
    payment: { select: { method: true, status: true, reference: true, proofType: true, verifiedAt: true } },
  } });
  if (!order) notFound();
  const payment = order.payment;
  const orderOptions = orderTransitions[order.status].filter(option => option === "CANCELLED" ?
    payment?.status !== "PAID" : payment?.method !== "BANK_TRANSFER" || payment.status === "PAID");
  const verify = payment?.method === "BANK_TRANSFER" && payment.status === "AWAITING_VERIFICATION" && order.status !== "CANCELLED";
  const cod = payment?.method === "COD" && payment.status === "PENDING" && order.status === "DELIVERED";
  const refund = payment?.status === "PAID" && payment.method !== "ONLINE";
  return <>
    <Link className="text-link" href="/admin/orders">All orders</Link><h1 className="admin-title">{order.number}</h1>
    <p className="muted">{dateLabel(order.createdAt)} · {statusLabel(order.status)}</p>
    <div className="commerce">
      <section className="stack"><h3>Items</h3>
        <div className="table-scroll"><table><thead><tr><th>Product</th><th>SKU and size</th><th>Quantity</th><th>Unit price</th></tr></thead>
          <tbody>{order.items.map(item => <tr key={item.id}><td>{item.productName}</td><td>{item.sku} · {item.sizeMl} ml</td><td>{item.quantity}</td><td>{money(item.unitPrice)}</td></tr>)}</tbody>
        </table></div>
        <div className="panel stack"><div className="split"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
          <div className="split"><span>Delivery</span><span>{money(order.delivery)}</span></div>
          <div className="split total"><span>Total</span><span>{money(order.total)}</span></div></div>
      </section>
      <aside className="stack">
        <section className="panel stack"><h3>Customer and delivery</h3>
          <Link className="text-link" href={"/admin/customers/" + order.customerId}>{order.customerName}</Link>
          <div>{order.customerEmail}<br/>{order.customerPhone}</div><div>{order.address.line}<br/>{order.address.city}</div>
          {order.notes && <p>Customer notes · {order.notes}</p>}
        </section>
        {payment && <section className="panel stack"><h3>Payment</h3><p>{statusLabel(payment.method)} · {statusLabel(payment.status)}</p>
          {payment.reference && <p>Transaction reference · {payment.reference}</p>}
          {payment.verifiedAt && <p>Verified · {dateLabel(payment.verifiedAt)}</p>}
          {payment.proofType && <a className="text-link" href={"/api/admin/orders/" + id + "/proof"} download>Download payment proof</a>}
        </section>}
        {(verify || cod || refund) && <AdminForm action={setPaymentStatus.bind(null, id)} text="Save Payment Status">
          <label>Payment action<select name="status">
            {verify && <><option value="PAID">Verify bank transfer</option><option value="FAILED">Reject bank transfer</option></>}
            {cod && <option value="PAID">Record cash received</option>}
            {refund && <option value="REFUNDED">Record completed refund</option>}
          </select></label>
        </AdminForm>}
        {!!orderOptions.length && <AdminForm action={setOrderStatus.bind(null, id)} text="Update Order">
          <label>Order status<select name="status">{orderOptions.map(option => <option key={option} value={option}>{statusLabel(option)}</option>)}</select></label>
        </AdminForm>}
      </aside>
    </div>
  </>;
}

