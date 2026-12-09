import Link from "next/link";

export default function NotFound() {
  return <main id="main" className="wrap page-space"><p className="eyebrow">404</p><h1>Page not found</h1>
    <Link href="/collection" className="text-link">Explore the collection</Link></main>;
}

