import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { dateLabel, pageNumber, statusLabel } from "@/lib/admin-display";
import { Pagination, listSize } from "@/components/admin-list";

export default async function Inventory({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const page = pageNumber((await searchParams).page);
  const [movements, low] = await Promise.all([
    db.inventoryTransaction.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { variant: { include: { product: true } }, order: { select: { id: true, number: true } } },
      take: listSize + 1, skip: (page - 1) * listSize }),
    db.productVariant.findMany({ where: { active: true, stock: { lte: 5 }, product: { status: "ACTIVE" } },
      orderBy: { stock: "asc" }, take: 25, include: { product: true } }),
  ]);
  return <><h1 className="admin-title">Inventory</h1>
    <section className="panel stack"><h3>Low stock</h3>
      {low.length ? low.map(variant => <Link className="text-link" key={variant.id} href={"/admin/products/" + variant.productId}>
        {variant.product.name} · {variant.sizeMl} ml · {variant.stock} available
      </Link>) : <p className="muted">No active products at five units or fewer.</p>}
    </section>
    <h3>Inventory movements</h3>
    {movements.length ? <div className="table-scroll"><table><thead><tr><th>Variant</th><th>Change</th><th>Type</th><th>Reason</th><th>Order</th><th>Date</th></tr></thead>
      <tbody>{movements.slice(0, listSize).map(movement => <tr key={movement.id}>
        <td><Link href={"/admin/products/" + movement.variant.productId} className="text-link">{movement.variant.sku}</Link></td>
        <td>{movement.delta > 0 ? "+" : ""}{movement.delta}</td><td>{statusLabel(movement.kind)}</td><td>{movement.reason}</td>
        <td>{movement.order ? <Link className="text-link" href={"/admin/orders/" + movement.order.id}>{movement.order.number}</Link> : "—"}</td><td>{dateLabel(movement.createdAt)}</td>
      </tr>)}</tbody></table></div> : <p className="muted">No movements on this page.</p>}
    <Pagination page={page} more={movements.length > listSize} path="/admin/inventory"/>
  </>;
}

