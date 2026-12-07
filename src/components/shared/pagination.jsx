import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";

const btn =
  "inline-flex h-9 max-lg:h-11 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium transition hover:bg-muted";

/** Server-rendered pagination that preserves the current search params. */
export function Pagination({ page, pageCount, total, pathname, searchParams }) {
  if (pageCount <= 1) return <p className="text-xs text-muted-foreground">{total} total</p>;

  const href = (p) => {
    const params = new URLSearchParams(searchParams);
    if (p > 1) params.set("page", String(p));
    else params.delete("page");
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs text-muted-foreground">
        Page {page} of {pageCount} · {total} total
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link className={btn} href={href(page - 1)} scroll={false}>
            <ChevronLeft size={16} /> Prev
          </Link>
        ) : (
          <span className={cn(btn, "pointer-events-none opacity-40")}>
            <ChevronLeft size={16} /> Prev
          </span>
        )}
        {page < pageCount ? (
          <Link className={btn} href={href(page + 1)} scroll={false}>
            Next <ChevronRight size={16} />
          </Link>
        ) : (
          <span className={cn(btn, "pointer-events-none opacity-40")}>
            Next <ChevronRight size={16} />
          </span>
        )}
      </div>
    </div>
  );
}
