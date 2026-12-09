import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { catalogue, findProduct } from "@/lib/catalogue";
import { safeJson, siteUrl } from "@/lib/seo";
import { ProductGallery } from "@/components/product-gallery";
import { ProductPurchase } from "@/components/product-purchase";
import { ProductCard } from "@/components/product-card";
import type { CartProduct } from "@/lib/commerce-types";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await findProduct((await params).slug);
  if (!product) return { title: "Fragrance unavailable", robots: { index: false } };
  const title = product.seoTitle || product.name;
  const description = product.seoDescription || product.shortDescription;
  const url = "/product/" + product.slug;
  return {
    title, description, alternates: { canonical: url },
    robots: product.sample ? { index: false } : undefined,
    openGraph: { title, description, url, images: product.images.slice(0,1).map(image => ({ url: image.url, alt: image.alt })) },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await findProduct((await params).slug);
  if (!product) notFound();
  const related = (await catalogue()).filter(item => item.id !== product.id)
    .sort((a,b) => Number(b.categoryId === product.categoryId) - Number(a.categoryId === product.categoryId)).slice(0,4);
  const cartProduct: CartProduct = {
    name: product.name, slug: product.slug, image: product.images[0]?.url ?? null, sample: product.sample,
    variants: product.variants.map(({ id, sizeMl, price, sku, stock }) => ({ id, sizeMl, price, sku, stock })),
  };
  const url = siteUrl + "/product/" + product.slug;
  const schema = {
    "@context": "https://schema.org", "@type": "Product",
    name: product.name, description: product.description, brand: { "@type": "Brand", name: "RAW NOTE" },
    url, image: product.images.map(image => new URL(image.url, siteUrl).href),
    offers: product.variants.map(variant => ({
      "@type": "Offer", priceCurrency: "PKR", price: (Math.floor(variant.price / 100)) + "." + String(variant.price % 100).padStart(2,"0"),
      url, sku: variant.sku, availability: "https://schema.org/" + (variant.stock ? "InStock" : "OutOfStock"),
    })),
  };
  const notes = [["Top", product.topNotes], ["Heart", product.heartNotes], ["Base", product.baseNotes]] as const;

  return <div className="wrap page-space stack">
    {!product.sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(schema) }}/>}
    <div className="detail">
      <ProductGallery images={product.images}/>
      <div className="stack detail-header">
        <p className="eyebrow">{product.category?.name ?? "RAW NOTE"} · Signature collection</p>
        <h1>{product.name}</h1><p className="lede">{product.description}</p>
        {product.sample && <p className="notice">Demo listing. Concept imagery, prices and stock are for testing.</p>}
        <dl className="notes">{notes.map(([label, values]) => <div key={label}><dt>{label} notes</dt><dd>{values.join(", ") || "To be confirmed"}</dd></div>)}</dl>
        <ProductPurchase product={cartProduct}/>
      </div>
    </div>
    {!!related.length && <section className="home-section stack"><h2>Explore another scent</h2>
      <div className="product-grid">{related.map(item => <ProductCard key={item.id} product={item}/>)}</div>
    </section>}
  </div>;
}

