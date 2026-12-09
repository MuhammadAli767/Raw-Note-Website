import { db } from "./db";
import { defaultAnnouncement } from "./initial-products";

export async function storeSettings() {
  return await db.storeSettings.findUnique({ where: { id: 1 } }) ?? {
    id: 1, name: "RAW NOTE", announcement: defaultAnnouncement, contactEmail: null, contactPhone: null,
    deliveryFee: 0, freeDeliveryAt: null, codEnabled: true, bankEnabled: false, newsletterEnabled: true,
    bankName: null, bankTitle: null, bankAccount: null, bankIban: null, bankInstructions: null,
  };
}

export function bankAvailable(settings: Awaited<ReturnType<typeof storeSettings>>) {
  return Boolean(settings.bankEnabled && settings.bankName && settings.bankTitle && (settings.bankAccount || settings.bankIban));
}

