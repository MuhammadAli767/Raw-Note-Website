import Link from "next/link";
import { storeSettings } from "@/lib/store";

export const metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const settings = await storeSettings();
  return <div className="wrap page-space stack">
    <p className="eyebrow">Customer care</p><h1>Contact</h1>
    {settings.contactEmail || settings.contactPhone ? <div className="stack">
      {settings.contactEmail && <p><a className="text-link" href={"mailto:" + settings.contactEmail}>{settings.contactEmail}</a></p>}
      {settings.contactPhone && <p><a className="text-link" href={"tel:" + settings.contactPhone.replace(/[^+\d]/g,"")}>{settings.contactPhone}</a></p>}
    </div> : <p className="muted">Customer care details will be posted here before launch.</p>}
    <Link className="text-link" href="/collection">Browse fragrances</Link>
  </div>;
}

