import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/admin";
import { AdminLogin } from "@/components/admin-login";

export const metadata = { title: "Admin Sign-in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return <main className="login stack" id="main">
    <Link href="/" className="wordmark">RAW NOTE</Link>
    <div className="panel stack"><h1 className="admin-title">Admin sign-in</h1><AdminLogin/></div>
    <Link href="/" className="text-link">Back to the store</Link>
  </main>;
}

