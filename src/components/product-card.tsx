import Image from "next/image";
import Link from "next/link";
import { fromPrice, type CatalogProduct } from "@/lib/catalogue";
import { money } from "@/lib/money";

export function ProductCard({ product }: { product: CatalogProduct }) {
  const image = product.images[0];
  const price = fromPrice(product);
  const available = product.variants.some(variant => variant.stock > 0);
  return <article className="product-card">
    <Link className="product-media" href={"/product/" + product.slug} aria-label={product.name}>
      {image && <Image src={image.url} alt={image.alt} fill sizes="(max-width:740px) 48vw, (max-width:1020px) 32vw, 24vw"/>}
      {!available && <span className="card-mark">Unavailable</span>}
    </Link>
    <div className="card-meta">
      {product.category && <span className="eyebrow">{product.category.name}</span>}
      <h3><Link href={"/product/" + product.slug}>{product.name}</Link></h3>
      <p className="muted">{product.shortDescription}</p>
      {price !== null && <p className="price">{product.sample ? "Demo from " : "From "}{money(price)}</p>}
    </div>
  </article>;
}

