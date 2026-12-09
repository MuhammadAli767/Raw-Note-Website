import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { ProductForm } from "@/components/product-admin";

export default async function NewProduct() {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { name: "asc" } });
  return <><h1 className="admin-title">Add product</h1><ProductForm categories={categories}/></>;
}

