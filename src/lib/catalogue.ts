import { Prisma } from "@prisma/client";
import { db } from "./db";

export const productInclude = {
  category: true,
  images: { orderBy: [{ position: "asc" }, { id: "asc" }] },
  variants: { where: { active: true }, orderBy: { sizeMl: "asc" } },
} satisfies Prisma.ProductInclude;

export type CatalogProduct = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export async function catalogue() {
  return db.product.findMany({
    where: { status: "ACTIVE" },
    include: productInclude,
    orderBy: { createdAt: "asc" },
  });
}

export async function findProduct(slug: string) {
  return db.product.findFirst({ where: { slug, status: "ACTIVE" }, include: productInclude });
}

export function fromPrice(product: CatalogProduct) {
  const available = product.variants.filter(variant => variant.stock > 0);
  const variants = available.length ? available : product.variants;
  return variants.length ? Math.min(...variants.map(variant => variant.price)) : null;
}

