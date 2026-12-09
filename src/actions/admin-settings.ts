"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { minorUnits } from "@/lib/money";

type Result = { error?: string; message?: string };

export async function saveSettings(_: Result, form: FormData): Promise<Result> {
  await requireAdmin();
  try {
    const field = (name: string, max: number) => z.string().trim().max(max).parse(form.get(name) ?? "");
    const name = z.string().min(2).parse(field("name", 80));
    const contactEmail = field("contactEmail", 254);
    if (contactEmail) z.email().parse(contactEmail);
    const contactPhone = field("contactPhone", 30);
    const bankEnabled = form.has("bankEnabled");
    const bankName = field("bankName", 100), bankTitle = field("bankTitle", 100);
    const bankAccount = field("bankAccount", 80), bankIban = field("bankIban", 80);
    const freeAt = field("freeDeliveryAt", 12);
    if (bankEnabled && (!bankName || !bankTitle || (!bankAccount && !bankIban))) {
      return { error: "Enter a bank name, account title and account number or IBAN to enable Bank Transfer." };
    }
    const data = {
      name, contactEmail: contactEmail || null, contactPhone: contactPhone || null,
      deliveryFee: minorUnits(field("deliveryFee", 12)), freeDeliveryAt: freeAt ? minorUnits(freeAt) : null,
      codEnabled: form.has("codEnabled"), bankEnabled, bankName: bankName || null, bankTitle: bankTitle || null,
      bankAccount: bankAccount || null, bankIban: bankIban || null, bankInstructions: field("bankInstructions", 1250) || null,
      announcement: field("announcement", 150), newsletterEnabled: form.has("newsletterEnabled"),
    };
    await db.storeSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  } catch (error) {
    return { error: error instanceof z.ZodError ? "Check the store settings fields." :
      error instanceof Error && !("code" in error) ? error.message : "Could not save settings." };
  }
  revalidatePath("/", "layout");
  return { message: "Store settings saved." };
}

