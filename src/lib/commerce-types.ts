import { z } from "zod";

export const quantityLimit = 20;
export const maxOrderMinor = 2_000_000_000;

export const cartLines = z.array(z.object({
  variantId: z.string().regex(/^[a-z0-9]{10,40}$/),
  quantity: z.number().int().min(1).max(quantityLimit),
})).min(1).max(30).refine(lines => new Set(lines.map(line => line.variantId)).size === lines.length, "Duplicate variant.");

export const cartProduct = z.object({
  name: z.string(),
  slug: z.string(),
  image: z.string().nullable(),
  sample: z.boolean(),
  variants: z.array(z.object({
    id: z.string(),
    sizeMl: z.number(),
    price: z.number(),
    sku: z.string(),
    stock: z.number(),
  })),
});

export const storedLine = z.object({ product: cartProduct, variantId: z.string(), quantity: z.number().int().min(1).max(quantityLimit) });
export type CartProduct = z.infer<typeof cartProduct>;
export type StoredLine = z.infer<typeof storedLine>;

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  phone: z.string().trim().regex(/^[+\d][\d ()-]{7,24}$/, "Enter a valid phone number."),
  city: z.string().trim().min(2).max(100),
  address: z.string().trim().min(8).max(400),
  notes: z.string().trim().max(1000),
  method: z.enum(["COD", "BANK_TRANSFER"]),
  reference: z.string().trim().max(120),
}).refine(value => value.method !== "BANK_TRANSFER" || value.reference.length >= 3, {
  path: ["reference"], message: "Enter the bank transfer reference.",
});
export type CheckoutContact = z.infer<typeof contactSchema>;


