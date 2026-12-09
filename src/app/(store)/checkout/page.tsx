import { CheckoutForm } from "@/components/checkout-form";
import { bankAvailable, storeSettings } from "@/lib/store";

export const metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout() {
  const settings = await storeSettings();
  const config = { cod: settings.codEnabled, bank: bankAvailable(settings) ? {
    name: settings.bankName!, title: settings.bankTitle!, account: settings.bankAccount, iban: settings.bankIban, instructions: settings.bankInstructions,
  } : null };
  return <div className="wrap page-space stack"><h1>Checkout</h1><CheckoutForm config={config}/></div>;
}

