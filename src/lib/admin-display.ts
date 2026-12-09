export function statusLabel(status: string) {
  const special: Record<string, string> = { COD: "Cash on Delivery", BANK_TRANSFER: "Bank Transfer", ONLINE: "Online payment" };
  return special[status] ?? status.toLowerCase().replaceAll("_", " ").replace(/^./, character => character.toUpperCase());
}

export function dateLabel(value: Date) {
  return new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(value);
}

export function pageNumber(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,4}$/.test(value) ? Number(value) : 1;
}

