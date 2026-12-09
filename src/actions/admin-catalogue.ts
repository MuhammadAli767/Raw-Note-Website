"use server";

import { Prisma, ProductStatus } from "@prisma/client";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { minorUnits } from "@/lib/money";
import { sizes } from "@/lib/initial-products";
import { productImageUrl, uploadProductImage } from "@/lib/product-images";

type Result = { error?: string; message?: string };
const value = (form: FormData, field: string) => String(form.get(field) ?? "").trim();
const text = (max: number) => z.string().max(max);
const noteList = (notes: string) => notes.split(",").map(note => note.trim()).filter(Boolean);
const productForm = z.object({
  name: text(90).min(1), slug: text(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens for the slug."),
  category: text(80), description: text(6500).min(1), shortDescription: text(280).min(1),
  topNotes: text(600), heartNotes: text(600), baseNotes: text(600),
  seoTitle: text(90), seoDescription: text(250), status: z.enum(ProductStatus),
});
const productFields = Object.keys(productForm.shape);

function issue(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return "That slug, SKU, category or bottle size already exists.";
    if (error.code === "P2025") return "This record no longer exists.";
  }
  if (error instanceof z.ZodError) return "Check " + String(error.issues[0]?.path[0] ?? "the form") + ": " + error.issues[0]?.message;
  return error instanceof Error && !(error instanceof Prisma.PrismaClientKnownRequestError) ? error.message : "The change could not be saved.";
}

function refresh() {
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
}

export async function saveProduct(id: string | null, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  let productId: string;
  try {
    const input = productForm.parse(Object.fromEntries(productFields.map(field => [field, value(form, field)])));
    const data = {
      name: input.name, slug: input.slug, description: input.description, shortDescription: input.shortDescription,
      topNotes: noteList(input.topNotes), heartNotes: noteList(input.heartNotes), baseNotes: noteList(input.baseNotes),
      seoTitle: input.seoTitle || null, seoDescription: input.seoDescription || null, status: input.status,
      featured: form.has("featured"), sample: form.has("sample"),
    };
    const product = await db.$transaction(async tx => {
      const category = input.category ? await tx.category.upsert({
        where: { name: input.category }, create: { name: input.category }, update: {},
      }) : null;
      const payload = { ...data, categoryId: category?.id ?? null };
      return id ? tx.product.update({ where: { id }, data: payload }) : tx.product.create({ data: payload });
    });
    productId = product.id;
  } catch (error) { return { error: issue(error) }; }
  refresh();
  if (!id) redirect("/admin/products/" + productId);
  return { message: "Product saved." };
}

export async function saveVariant(productId: string, variantId: string | null, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  try {
    const sizeMl = Number(value(form, "sizeMl"));
    if (!sizes.some(size => size === sizeMl)) throw new Error("Choose a supported bottle size.");
    const sku = z.string().min(1).max(60).parse(value(form, "sku"));
    const price = minorUnits(value(form, "price"));
    const active = form.has("active");
    if (active && price === 0) throw new Error("An active variant needs a price greater than zero.");
    await db.$transaction(async tx => {
      if (variantId) await tx.productVariant.update({ where: { id: variantId, productId }, data: { sizeMl, sku, price, active } });
      else await tx.productVariant.create({ data: { productId, sizeMl, sku, price, active } });
    });
  } catch (error) { return { error: issue(error) }; }
  refresh();
  return { message: "Variant saved." };
}

export async function adjustStock(variantId: string, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  try {
    const delta = z.string().regex(/^[+-]?\d{1,6}$/).transform(Number).refine(number => number !== 0).parse(value(form, "delta"));
    const reason = z.string().min(3).max(220).parse(value(form, "reason"));
    await db.$transaction(async tx => {
      const update = await tx.productVariant.updateMany({ where: { id: variantId,
        stock: { gte: Math.max(0, -delta), lte: 1_000_000 - Math.max(delta, 0) } },
        data: { stock: { increment: delta } } });
      if (update.count !== 1) throw new Error("Adjustment would be outside the permitted stock range.");
      await tx.inventoryTransaction.create({ data: { variantId, reason, delta, kind: "MANUAL" } });
    });
  } catch (error) { return { error: issue(error) }; }
  refresh();
  return { message: "Stock movement recorded." };
}

export async function saveImage(productId: string, imageId: string | null, _: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  try {
    if (form.has("remove")) {
      if (!imageId) throw new Error("Choose a saved image.");
      await db.productImage.delete({ where: { id: imageId, productId } });
      refresh();
      return { message: "Image removed from the gallery." };
    }
    const alt = z.string().min(2).max(180).parse(value(form, "alt"));
    const position = z.coerce.number().int().min(0).max(100).parse(value(form, "position"));
    const file = form.get("file");
    const url = file instanceof File && file.size ? await uploadProductImage(file) : value(form, "url");
    if (!productImageUrl(url)) throw new Error("Enter a local product image path or a URL from the configured Cloudinary library.");
    const data = { url, alt, position };
    if (imageId) await db.productImage.update({ where: { id: imageId, productId }, data });
    else await db.productImage.create({ data: { productId, ...data } });
  } catch (error) { return { error: issue(error) }; }
  refresh();
  return { message: "Image saved." };
}


