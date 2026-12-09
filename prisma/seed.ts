import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { initialProducts, sizes } from "../src/lib/initial-products";

const db = new PrismaClient();

async function seed() {
  const demo = process.env.SEED_DEMO === "true";
  if (demo && process.env.NODE_ENV === "production") throw new Error("Demo seeding is disabled in production.");
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password ||
      password.length < 14 || Buffer.byteLength(password) > 72) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (14 characters minimum, 72 bytes maximum) in .env.");
  }

  await db.$transaction(async (tx) => {
    await tx.storeSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { deliveryFee: demo ? 25000 : 0 },
    });
    for (const item of initialProducts) {
      const category = demo ? await tx.category.upsert({
        where: { name: item.previewFamily }, update: {}, create: { name: item.previewFamily },
      }) : null;
      const stock = demo ? 12 : 0;
      await tx.product.upsert({
        where: { slug: item.slug },
        update: {},
        create: {
          slug: item.slug,
          name: item.name,
          shortDescription: demo ? "An introduction to the RAW NOTE collection." : "Product description pending approval.",
          description: demo ? "A preview of the RAW NOTE fragrance collection. Its fragrance notes and specifications are awaiting confirmation." : "Product details are awaiting approval.",
          sample: true,
          featured: item.slug === "ameer",
          status: demo ? "ACTIVE" : "DRAFT",
          categoryId: category?.id,
          images: { create: { url: "/images/products/" + item.slug + ".webp", alt: item.name + " concept bottle" } },
          variants: { create: sizes.map((sizeMl, index) => ({
            sizeMl,
            sku: "RN-" + item.slug.toUpperCase() + "-" + sizeMl,
            price: demo ? item.previewPrice + index * 170000 : 0,
            stock,
            active: demo,
            movements: stock ? { create: { kind: "MANUAL" as const, delta: stock, reason: "Demo seed stock" } } : undefined,
          })) },
        }
      });
    }
    await tx.user.upsert({
      where: { email },
      update: {},
      create: { email, name: "Store administrator", passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" },
    });
  });
}

seed()
  .then(() => console.log("RAW NOTE seed finished. Existing records were preserved."))
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(() => db.$disconnect());

