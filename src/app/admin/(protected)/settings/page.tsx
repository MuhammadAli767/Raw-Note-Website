import { storeSettings } from "@/lib/store";
import { requireAdmin } from "@/lib/admin";
import { saveSettings } from "@/actions/admin-settings";
import { AdminForm } from "@/components/admin-form";
import { db } from "@/lib/db";

export default async function Settings() {
  await requireAdmin();
  const [settings, subscribers] = await Promise.all([storeSettings(), db.newsletterSubscriber.count()]);
  return <><h1 className="admin-title">Store settings</h1>
    <AdminForm action={saveSettings} text="Save Settings">
      <div className="field-grid">
        <h3 className="field-full">Contact and delivery</h3>
        <label>Store name<input name="name" defaultValue={settings.name} required maxLength={80}/></label>
        <label>Contact email<input name="contactEmail" type="email" defaultValue={settings.contactEmail ?? ""}/></label>
        <label>Contact phone<input name="contactPhone" type="tel" defaultValue={settings.contactPhone ?? ""}/></label>
        <label>Delivery fee (PKR)<input name="deliveryFee" inputMode="decimal" defaultValue={(settings.deliveryFee / 100).toFixed(2)} required/></label>
        <label>Free delivery at (PKR)<input name="freeDeliveryAt" inputMode="decimal" defaultValue={settings.freeDeliveryAt === null ? "" : (settings.freeDeliveryAt / 100).toFixed(2)}/></label>
        <label>Announcement<input name="announcement" defaultValue={settings.announcement} maxLength={150}/></label>
        <h3 className="field-full">Payment methods</h3>
        <label className="check"><input name="codEnabled" type="checkbox" defaultChecked={settings.codEnabled}/> Cash on Delivery</label>
        <label className="check"><input name="bankEnabled" type="checkbox" defaultChecked={settings.bankEnabled}/> Bank Transfer</label>
        <label>Bank name<input name="bankName" defaultValue={settings.bankName ?? ""}/></label>
        <label>Account title<input name="bankTitle" defaultValue={settings.bankTitle ?? ""}/></label>
        <label>Account number<input name="bankAccount" defaultValue={settings.bankAccount ?? ""}/></label>
        <label>IBAN<input name="bankIban" defaultValue={settings.bankIban ?? ""}/></label>
        <label className="field-full">Payment instructions<textarea name="bankInstructions" defaultValue={settings.bankInstructions ?? ""} maxLength={1250}/></label>
        <p className="muted field-full">Online payment awaits a configured provider.</p>
        <h3 className="field-full">Newsletter</h3>
        <label className="check"><input name="newsletterEnabled" type="checkbox" defaultChecked={settings.newsletterEnabled}/> Accept sign-ups</label>
        <p className="muted">{subscribers} subscribers</p>
      </div>
    </AdminForm>
  </>;
}

