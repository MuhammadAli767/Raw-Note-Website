import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Our Story", alternates: { canonical: "/about" } };

export default function About() {
  return <div className="wrap page-space stack">
    <p className="eyebrow">The house</p><h1>Our story</h1>
    <div className="editorial">
      <div className="editorial-media"><Image src="/images/banners/studio.webp" alt="Smoky basalt in the RAW NOTE concept studio" fill sizes="(max-width:740px) 100vw, 45vw"/></div>
      <div className="editorial-copy">
        <h2>Scents That Leave a Signature.</h2>
        <p className="lede">RAW NOTE is an independent fragrance house for Pakistan. We see scent as a personal choice, shaped by how you feel and how you want to be remembered.</p>
        <Button asChild variant="outline"><Link href="/collection">Explore Collection</Link></Button>
      </div>
    </div>
  </div>;
}

