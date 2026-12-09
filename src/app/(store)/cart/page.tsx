import { Bag } from "@/components/bag";
import { storeSettings } from "@/lib/store";

export const metadata = { title: "Shopping Bag", robots: { index: false } };

export default async function Cart() {
  const settings = await storeSettings();
  return <div className="wrap page-space stack"><h1>Shopping bag</h1><Bag fee={settings.deliveryFee} threshold={settings.freeDeliveryAt}/></div>;
}

