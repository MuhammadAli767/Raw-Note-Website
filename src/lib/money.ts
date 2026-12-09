const formatter = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

export function money(paisa: number) {
  const rupees = Math.floor(paisa / 100);
  const fractional = paisa % 100;
  return "₨ " + formatter.format(rupees) + (fractional ? "." + String(fractional).padStart(2, "0") : "");
}

export function minorUnits(value: string) {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) throw new Error("Enter a valid PKR amount with up to two decimal places.");
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export function deliveryCharge(subtotal: number, fee: number, threshold: number | null) {
  return subtotal === 0 || (threshold !== null && subtotal >= threshold) ? 0 : fee;
}

