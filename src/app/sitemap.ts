import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await db.product.findMany({ where: { status: "ACTIVE", sample: false }, select: { slug: true, updatedAt: true } });
  return [
    ...["", "/collection", "/about", "/contact"].map(path => ({ url: siteUrl + path })),
    ...products.map(product => ({ url: siteUrl + "/product/" + product.slug, lastModified: product.updatedAt })),
  ];
}

