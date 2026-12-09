import Link from "next/link";

export const listSize = 25;

export function Pagination({ page, more, path, query = {} }: { page: number; more: boolean; path: string; query?: Record<string, string> }) {
  const href = (number: number) => path + "?" + new URLSearchParams({ ...query, page: String(number) });
  if (page === 1 && !more) return null;
  return <nav className="row" aria-label="Pagination">
    {page > 1 && <Link href={href(page - 1)} className="text-link">Previous</Link>}
    <small>Page {page}</small>
    {more && <Link href={href(page + 1)} className="text-link">Next</Link>}
  </nav>;
}

