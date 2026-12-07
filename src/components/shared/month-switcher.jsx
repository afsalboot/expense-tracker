import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

const btn = "inline-flex size-9 items-center justify-center rounded-lg border border-border hover:bg-muted";

/** Prev / current / next month links using ?month=YYYY-MM. */
export function MonthSwitcher({ pathname, label, prevKey, nextKey, isCurrent }) {
  return (
    <div className="flex items-center gap-2">
      <Link className={btn} href={`${pathname}?month=${prevKey}`} aria-label="Previous month" scroll={false}>
        <ChevronLeft size={16} />
      </Link>
      <span className="min-w-36 text-center text-sm font-semibold">{label}</span>
      <Link className={btn} href={`${pathname}?month=${nextKey}`} aria-label="Next month" scroll={false}>
        <ChevronRight size={16} />
      </Link>
      {!isCurrent && (
        <Link href={pathname} className="text-xs font-medium text-muted-foreground hover:text-foreground">
          This month
        </Link>
      )}
    </div>
  );
}
