import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { pageNumber, statusLabel } from "@/lib/admin-display";
import { Pagination, listSize } from "@/components/admin-list";
import { Button } from "@/components/ui/button";

export default async function Products({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const page = pageNumber((await searchParams).page);
  const products = await db.product.findMany({
    include: { category: true, _count: { select: { variants: true } } }, orderBy: [{ name: "asc" }, { id: "asc" }],
    take: listSize + 1, skip: (page - 1) * listSize,
  });
  return <><div className="split"><h1 className="admin-title">Products</h1><Button asChild><Link href="/admin/products/new">Add Product</Link></Button></div>
    {products.length ? <div className="table-scroll"><table><thead><tr><th>Fragrance</th><th>Family</th><th>Status</th><th>Sizes</th><th>Demo</th></tr></thead>
      <tbody>{products.slice(0,listSize).map(product => <tr key={product.id}><td><Link className="text-link" href={"/admin/products/" + product.id}>{product.name}</Link></td>
        <td>{product.category?.name ?? "—"}</td><td>{statusLabel(product.status)}</td><td>{product._count.variants}</td><td>{product.sample ? "Yes" : "—"}</td></tr>)}</tbody>
    </table></div> : <p className="muted">No products on this page.</p>}
    <Pagination page={page} more={products.length > listSize} path="/admin/products"/>
  </>;
}

