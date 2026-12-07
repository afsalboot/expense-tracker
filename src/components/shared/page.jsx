import Link from "next/link";
import { cn } from "cn";

export function PageHeader({ title, description, children, actionsClassName }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && (
        <div className={cn("flex flex-wrap items-center gap-2 max-sm:w-full max-sm:*:flex-1 max-sm:*:justify-center", actionsClassName)}>{children}</div>
      )}
    </div>
  );
}

/**
 * Card section. Give it a fixed height via className (e.g. "h-[26rem]") and the body
 * scrolls inside it; `footer` stays pinned to the bottom.
 */
export function Panel({ title, description, action, footer, className, bodyClassName, children }) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 text-card-foreground", className)}>
      {(title || action) && (
        <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="truncate font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn("min-h-0 flex-1", bodyClassName)}>{children}</div>
      {footer && <div className="-mx-5 -mb-5 mt-3 shrink-0 border-t border-border">{footer}</div>}
    </section>
  );
}

/** Full-width "View all →" link for a Panel footer. */
export function PanelFooterLink({ href, children }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center justify-center gap-1 rounded-b-2xl text-xs font-medium text-muted-foreground transition hover:bg-muted/60 hover:text-foreground"
    >
      {children} →
    </Link>
  );
}

export function EmptyState({ icon: Icon, title, description, children, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-14 text-center", className)}>
      {Icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <Icon size={22} />
        </div>
      )}
      <h3 className="font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function ProgressBar({ value, color, className }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

/** Green → amber → red depending on how much of a budget is used. */
export const budgetColor = (ratio) => (ratio >= 1 ? "#dc2626" : ratio >= 0.8 ? "#d97706" : "#16a34a");

export function Skeleton({ className }) {
  return <div className={cn("animate-pulse rounded-lg bg-muted", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}
