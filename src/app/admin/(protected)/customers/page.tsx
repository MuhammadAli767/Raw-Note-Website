import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { pageNumber } from "@/lib/admin-display";
import { money } from "@/lib/money";
import { Pagination, listSize } from "@/components/admin-list";

export default async function Customers({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const page = pageNumber((await searchParams).page);
  const customers = await db.customer.findMany({ take: listSize + 1, skip: (page - 1) * listSize,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], include: { _count: { select: { orders: true } } } });
  const shown = customers.slice(0, listSize);
  const spending = await db.order.groupBy({
    by: ["customerId"], where: { customerId: { in: shown.map(customer => customer.id) }, payment: { status: "PAID" } },
    _sum: { total: true },
  });
  return <><h1 className="admin-title">Customers</h1>
    {shown.length ? <div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Total paid</th></tr></thead>
      <tbody>{shown.map(customer => <tr key={customer.id}><td><Link className="text-link" href={"/admin/customers/" + customer.id}>{customer.name}</Link></td>
        <td>{customer.email}</td><td>{customer.phone}</td><td>{customer._count.orders}</td>
        <td>{money(spending.find(item => item.customerId === customer.id)?._sum.total ?? 0)}</td></tr>)}</tbody></table></div>
      : <p className="muted">No customers on this page.</p>}
    <Pagination page={page} more={customers.length > listSize} path="/admin/customers"/>
  </>;
}

