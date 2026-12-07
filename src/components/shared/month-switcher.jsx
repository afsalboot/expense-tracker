import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

const btn = "inline-flex size-9 items-center justify-center rounded-lg border border-border hover:bg-muted";
const mobileBtn =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground active:bg-muted";

/** Prev / current / next month links using ?month=YYYY-MM. */
export function MonthSwitcher({ pathname, label, prevKey, nextKey, isCurrent }) {
  return (
    <>
      {/* Desktop (lg+): compact inline switcher. */}
      <div className="hidden items-center gap-2 lg:flex">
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

      {/* Phones/tablets: one full-width bar. The status line under the month keeps
          a fixed height, so the arrows never move when you leave the current month. */}
      <div className="flex w-full items-center gap-1 rounded-2xl border border-border bg-card p-1 sm:min-w-80 lg:hidden">
        <Link className={mobileBtn} href={`${pathname}?month=${prevKey}`} aria-label="Previous month" scroll={false}>
          <ChevronLeft size={20} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5 py-0.5">
          <span className="truncate text-base font-semibold" aria-live="polite">
            {label}
          </span>
          {isCurrent ? (
            <span className="inline-flex h-5 items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
              Current month
            </span>
          ) : (
            <Link
              href={pathname}
              scroll={false}
              className="inline-flex h-5 items-center gap-1 rounded-full bg-muted px-2 text-[11px] font-medium text-foreground transition hover:bg-muted/70"
            >
              <RotateCcw size={11} />
              Back to current month
            </Link>
          )}
        </div>
        <Link className={mobileBtn} href={`${pathname}?month=${nextKey}`} aria-label="Next month" scroll={false}>
          <ChevronRight size={20} />
        </Link>
      </div>
    </>
  );
}
