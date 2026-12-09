import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { adminLogout } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Store Administration", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <><header className="admin-head"><div className="wrap stack">
    <div className="split"><Link className="wordmark" href="/admin">RAW NOTE</Link>
      <form action={adminLogout} className="row"><span className="muted">{admin.name}</span><Button variant="outline">Sign out</Button></form>
    </div>
    <nav className="admin-nav" aria-label="Administration">
      <Link href="/admin">Overview</Link><Link href="/admin/products">Products</Link><Link href="/admin/orders">Orders</Link>
      <Link href="/admin/customers">Customers</Link><Link href="/admin/inventory">Inventory</Link><Link href="/admin/settings">Settings</Link><Link href="/">View store ↗</Link>
    </nav>
  </div></header><main className="wrap page-space stack" id="main">{children}</main></>;
}

