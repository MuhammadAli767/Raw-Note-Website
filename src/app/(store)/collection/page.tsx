import Link from "next/link";
import { catalogue, fromPrice } from "@/lib/catalogue";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { sizes } from "@/lib/initial-products";

export const metadata = { title: "The Collection", description: "Explore the RAW NOTE fragrance collection.", alternates: { canonical: "/collection" } };

export default async function Collection({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const get = (name: string) => typeof params[name] === "string" ? String(params[name]).trim().slice(0,100) : "";
  const query = get("q"), family = get("family"), size = get("size"), price = get("price"),
    availability = get("availability"), sort = get("sort");
  const products = await catalogue();
  const families = [...new Set(products.flatMap(product => product.category ? [product.category.name] : []))].sort();
  const found = products.filter(product => {
    if (family && product.category?.name !== family) return false;
    if (query && ![product.name, product.shortDescription, product.category?.name ?? ""].join(" ").toLowerCase().includes(query.toLowerCase())) return false;
    const variants = product.variants.filter(variant => !size || variant.sizeMl === Number(size));
    const priceMatch = variants.filter(variant => price === "under" ? variant.price < 400000 :
      price === "middle" ? variant.price >= 400000 && variant.price <= 650000 : price === "over" ? variant.price > 650000 : true);
    if ((size || price) && !priceMatch.length) return false;
    const available = priceMatch.some(variant => variant.stock > 0);
    return availability === "in" ? available : availability === "out" ? !available : true;
  });
  if (sort === "name") found.sort((a,b) => a.name.localeCompare(b.name));
  if (sort === "low" || sort === "high") found.sort((a,b) => {
    const aPrice = fromPrice(a), bPrice = fromPrice(b);
    if (aPrice === null) return bPrice === null ? 0 : 1;
    if (bPrice === null) return -1;
    return sort === "low" ? aPrice - bPrice : bPrice - aPrice;
  });
  return <div className="wrap page-space stack">
    <p className="eyebrow">RAW NOTE · Fragrances</p><h1>The Collection</h1>
    <p className="lede">Explore the collection by scent family, bottle size and availability.</p>
    <form className="filters" action="/collection">
      <label htmlFor="search">Search<input id="search" name="q" defaultValue={query} placeholder="Search fragrances" type="search" maxLength={100}/></label>
      <label>Family<select name="family" defaultValue={family}><option value="">All families</option>{families.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Size<select name="size" defaultValue={size}><option value="">All sizes</option>{sizes.map(item => <option key={item} value={item}>{item} ml</option>)}</select></label>
      <label>Price<select name="price" defaultValue={price}><option value="">Any price</option><option value="under">Under ₨ 4,000</option><option value="middle">₨ 4,000–6,500</option><option value="over">Over ₨ 6,500</option></select></label>
      <label>Availability<select name="availability" defaultValue={availability}><option value="">Any availability</option><option value="in">In stock</option><option value="out">Unavailable</option></select></label>
      <label>Sort<select name="sort" defaultValue={sort}><option value="">Collection order</option><option value="name">Name A–Z</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select></label>
      <Button type="submit">Apply</Button>
    </form>
    {products.some(product => product.sample) && <p className="notice">Demo products use sample prices and stock.</p>}
    <div className="split results"><p className="muted">{found.length} {found.length === 1 ? "fragrance" : "fragrances"}</p>
      {Object.values(params).some(Boolean) && <Link className="text-link" href="/collection">Clear filters</Link>}
    </div>
    {found.length ? <div className="product-grid">{found.map(product => <ProductCard product={product} key={product.id}/>)}</div>
      : <p className="muted">{products.length ? "No fragrances match these filters." : "Our fragrances will appear here when released."}</p>}
  </div>;
}

