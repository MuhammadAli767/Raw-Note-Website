import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { catalogue, type CatalogProduct } from "@/lib/catalogue";
import { HeroCarousel, type HeroSlide } from "@/components/hero-carousel";
import { HeroReveal } from "@/components/hero-reveal";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";

export const metadata = { alternates: { canonical: "/" } };

const campaignArt: Partial<Record<string, { name: string; tone: string; accent: string }>> = {
  jarrar: { name: "JARRAR", tone: "#080403", accent: "#f0be78" },
  junoon: { name: "JUNOON", tone: "#03070e", accent: "#a8cdf6" },
  "sahr-e-noor": { name: "SAHR E NOOR", tone: "#0b0305", accent: "#ffb4af" },
  zauq: { name: "ZAUQ", tone: "#030a09", accent: "#a9dfc2" },
  ameer: { name: "AMEER", tone: "#080402", accent: "#e7b080" },
  gul: { name: "GUL", tone: "#0e0409", accent: "#f5b4d0" },
  fatah: { name: "FATAH", tone: "#030904", accent: "#b9df92" },
};

function buildHeroSlides(products: CatalogProduct[]): HeroSlide[] {
  return [...products].sort((a, b) => Number(b.featured) - Number(a.featured)).flatMap(product => {
    const artwork = campaignArt[product.slug];
    const campaign = artwork?.name === product.name.toUpperCase() ? artwork : undefined;
    const image = campaign ? "/images/hero-scenes/" + product.slug + ".webp" : product.images[0]?.url;
    if (!image) return [];
    return [{
      slug: product.slug, name: product.name, family: product.category?.name, image,
      thumbnail: product.images[0]?.url ?? image,
      wide: Boolean(campaign), tone: campaign?.tone ?? "#0b0908", accent: campaign?.accent ?? "#d7c19a",
    }];
  });
}

export default async function Home() {
  const products = await catalogue();
  const featured = products.find(item => item.featured);
  const heroSlides = buildHeroSlides(products);
  const families = [...new Set(products.flatMap(item => item.category ? [item.category.name] : []))];
  return <>
    {heroSlides.length > 0 ? <HeroCarousel slides={heroSlides}/> : <section className="hero" aria-labelledby="hero-heading">
      <div className="hero-media"><Image src="/images/banners/hero.webp" alt="RAW NOTE AMEER concept bottle on dark volcanic stone" fill preload sizes="100vw"/></div>
      <div className="wrap hero-inner"><HeroReveal><div className="hero-copy">
        <p className="eyebrow eyebrow-line">An independent fragrance house</p>
        <h1 id="hero-heading">YOUR SCENT.<br/><em>YOUR SIGNATURE.</em></h1>
        <p className="lede">Discover fragrances crafted to express individuality, confidence, and timeless elegance.</p>
        <div className="row hero-actions">
          <Button asChild><Link href="/collection">Explore Collection <ArrowRight size={15}/></Link></Button>
          <Button asChild variant="outline"><Link href="/about">Discover Our Story</Link></Button>
        </div>
      </div></HeroReveal></div>
    </section>}
    <section className="intro"><div className="wrap">
      <p className="eyebrow">RAW NOTE · Pakistan</p>
      <h2>Scents That Leave a Signature.</h2>
    </div></section>
    <section className="wrap home-section">
      <div className="split section-title"><div><p className="eyebrow">The RAW NOTE edit</p><h2>Signature fragrances</h2></div>
        <Link className="text-link" href="/collection">View the collection <ArrowRight size={17}/></Link>
      </div>
      {products.length ? <div className="product-grid">{products.slice(0,4).map(product => <ProductCard key={product.id} product={product}/>)}</div>
        : <p className="muted">Our collection will be available here when it launches.</p>}
    </section>
    {families.length > 0 && <section className="families"><div className="wrap home-section">
      <div className="section-title"><p className="eyebrow">Fragrance discovery</p><h2>Find your family</h2></div>
      <div className="family-grid">{families.map(family => <Link href={"/collection?family=" + encodeURIComponent(family)} key={family}>
        <span>{family}</span><ArrowUpRight size={19}/></Link>)}</div>
    </div></section>}
    {featured && <section className="wrap home-section"><div className="editorial">
      <div className="editorial-media">{featured.images[0] && <Image src={featured.images[0].url} alt={featured.images[0].alt} fill sizes="(max-width:740px) 100vw, 45vw"/>}</div>
      <div className="editorial-copy"><p className="eyebrow">Featured fragrance</p><h2>{featured.name}</h2>
        <p className="lede">{featured.shortDescription}</p><Button asChild variant="outline"><Link href={"/product/" + featured.slug}>Discover {featured.name} <ArrowRight size={15}/></Link></Button>
      </div>
    </div></section>}
    <section className="philosophy"><div className="wrap home-section stack">
      <p className="eyebrow">Our philosophy</p><h2>Fragrance is personal.</h2>
      <p className="lede">A signature can be quiet or expressive. What matters is that it feels like yours.</p>
      <div><Link href="/about" className="text-link">Read our story <ArrowRight size={16}/></Link></div>
    </div></section>
  </>;
}



