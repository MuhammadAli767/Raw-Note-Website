import Link from "next/link";
import { Newsletter } from "./newsletter";
import type { storeSettings } from "@/lib/store";

export function StoreFooter({ settings }: { settings: Awaited<ReturnType<typeof storeSettings>> }) {
  return <footer className="footer"><div className="wrap">
    <div className="footer-main">
      <div className="stack" style={{ alignContent: "start" }}><Link href="/" className="wordmark">{settings.name}</Link>
        <p className="muted">Scents That Leave a Signature.</p>
      </div>
      <nav className="footer-nav" aria-label="Footer navigation">
        <Link href="/collection">Collection</Link><Link href="/about">Our Story</Link><Link href="/contact">Contact</Link>
      </nav>
      {settings.newsletterEnabled && <Newsletter />}
    </div>
    <div className="footer-bottom split"><span>© {new Date().getFullYear()} {settings.name}</span><span>Pakistan · PKR</span></div>
  </div></footer>;
}

