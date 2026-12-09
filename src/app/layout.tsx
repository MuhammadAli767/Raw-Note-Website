import type { Metadata } from "next";
import { siteUrl } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "RAW NOTE — Scents That Leave a Signature", template: "%s | RAW NOTE" },
  description: "Discover RAW NOTE, an independent fragrance house for scents that leave a signature.",
  openGraph: { type: "website", siteName: "RAW NOTE", images: ["/images/banners/hero.webp"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;
}


