import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { sizes } from "@/lib/initial-products";
import { hasCloudinary } from "@/lib/product-images";
import { ImageForm, ProductForm, StockForm, VariantForm } from "@/components/product-admin";

export default async function ProductAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { category: true, variants: { orderBy: { sizeMl: "asc" } },
      images: { orderBy: [{ position: "asc" }, { id: "asc" }] } } }),
    db.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!product) notFound();
  const available = sizes.filter(size => !product.variants.some(variant => variant.sizeMl === size));
  return <>
    <Link className="text-link" href="/admin/products">All products</Link><h1 className="admin-title">{product.name}</h1>
    <ProductForm product={product} categories={categories}/>
    <section className="stack">
      <div className="split"><h3>Bottle sizes and stock</h3><Link className="text-link" href="/admin/inventory">Inventory ledger</Link></div>
      {product.variants.map(variant => <details className="panel stack" key={variant.id}>
        <summary>{variant.sizeMl} ml · {variant.sku} · {variant.stock} in stock</summary>
        <VariantForm productId={id} variant={variant} available={available}/><StockForm variant={variant}/>
      </details>)}
      {!!available.length && <details className="panel"><summary>Add a bottle size</summary><VariantForm productId={id} available={available}/></details>}
    </section>
    <section className="stack"><h3>Product gallery</h3>
      {!hasCloudinary() && <p className="muted">Cloudinary upload becomes available after Cloudinary is configured.</p>}
      {product.images.map(image => <details className="panel" key={image.id}><summary>{image.position} · {image.alt}</summary>
        <ImageForm productId={id} image={image} position={image.position}/></details>)}
      <details className="panel"><summary>Add a gallery image</summary><ImageForm productId={id} position={Math.min(100, (product.images.at(-1)?.position ?? -1) + 1)}/></details>
    </section>
  </>;
}

