import Link from "next/link";
import { cn } from "@/lib/utils";

/** Previous / next links that keep the current filters. Renders nothing when everything fits on one page. */
export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const s = sp.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);
  const link = "inline-flex h-9 items-center rounded-xs border border-steel px-3 text-sm font-semibold text-chalk hover:border-chalk";

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-iron px-4 py-3 sm:px-5">
      <p className="text-sm text-smoke">
        {first > total ? `Page ${page} is empty.` : `Showing ${first}–${last} of ${total}`}
      </p>
      {pages > 1 ? (
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={href(page - 1)} className={link} rel="prev">
              Previous
            </Link>
          ) : (
            <span className={cn(link, "pointer-events-none opacity-40")} aria-disabled>
              Previous
            </span>
          )}
          {page < pages ? (
            <Link href={href(page + 1)} className={link} rel="next">
              Next
            </Link>
          ) : (
            <span className={cn(link, "pointer-events-none opacity-40")} aria-disabled>
              Next
            </span>
          )}
        </div>
      ) : null}
    </nav>
  );
}
