import { StoreHeader } from "@/components/store-header";
import { StoreFooter } from "@/components/store-footer";
import { CartProvider } from "@/components/cart-context";
import { storeSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await storeSettings();
  return <CartProvider>
    <StoreHeader name={settings.name} announcement={settings.announcement}/>
    <main id="main">{children}</main>
    <StoreFooter settings={settings}/>
  </CartProvider>;
}

