"use client";
import { useState } from "react";
import Image from "next/image";

export function ProductGallery({ images }: { images: { id: string; url: string; alt: string }[] }) {
  const [index, setIndex] = useState(0);
  const image = images[index] ?? images[0];
  return <section aria-label="Product gallery">
    <div className="gallery-main">{image && <Image key={image.id} src={image.url} alt={image.alt} fill preload={index === 0}
      sizes="(max-width:740px) 100vw, 52vw"/>}</div>
    {images.length > 1 && <div className="gallery-thumbnails">{images.map((item, position) => <button
      key={item.id} type="button" onClick={() => setIndex(position)} aria-label={"View " + item.alt} aria-pressed={index === position}>
      <Image src={item.url} alt="" fill sizes="65px"/>
    </button>)}</div>}
  </section>;
}

