"use client";

import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "cn";
import { TextInput } from "@/components/shared/form";

/**
 * Search + filters toolbar for list pages.
 * Desktop (lg+): a card with the search box, `filters(false)` inline and `action` on the right.
 * Phones/tablets: flat; a pill search box plus a round filter button that opens
 * `filters(true)` in a two-column panel. `chips` render underneath on every size.
 */
export function ListToolbar({ query, onQueryChange, searchLabel, placeholder, filters, panelCount = 0, action, chips }) {
  const [panelOpen, setPanelOpen] = useState(panelCount > 0);

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 max-lg:space-y-2 max-lg:rounded-none max-lg:border-0 max-lg:bg-transparent max-lg:p-0">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <TextInput
            type="search"
            enterKeyHint="search"
            aria-label={searchLabel}
            placeholder={placeholder}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            className="pl-9 max-lg:min-h-10 max-lg:rounded-full max-lg:border-transparent max-lg:bg-muted max-lg:py-2"
          />
        </div>
        {filters && <div className="flex shrink-0 gap-2 max-lg:hidden">{filters(false)}</div>}
        {action && <div className="shrink-0 max-lg:hidden">{action}</div>}
        {filters && (
          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-expanded={panelOpen}
            aria-label={panelCount ? `Filters (${panelCount} active)` : "Filters"}
            className={cn(
              "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors lg:hidden",
              panelOpen ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/70"
            )}
          >
            <SlidersHorizontal size={17} />
            {panelCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 inline-flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground ring-2 ring-background">
                {panelCount}
              </span>
            )}
          </button>
        )}
      </div>

      {filters && panelOpen && <div className="grid grid-cols-2 gap-2 lg:hidden">{filters(true)}</div>}

      {chips}
    </div>
  );
}

/** Pill chips with counts; scroll sideways on narrow screens. options: [{ value, label, icon?, count? }] */
export function FilterChips({ options, value, onChange, label }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {options.map(({ value: v, label: l, icon: Icon, count }) => {
        const on = value === v;
        return (
          <button
            key={v || "all"}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(v)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
              on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"
            )}
          >
            {Icon && <Icon size={14} />}
            {l}
            {count !== undefined && <span className={cn("text-xs tabular-nums", on ? "opacity-80" : "text-muted-foreground")}>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** "X of Y items · extra" line with a Clear button while filters are applied. */
export function ListSummary({ children, filtered, onClear }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>{children}</span>
      {filtered && (
        <button type="button" onClick={onClear} className="inline-flex min-h-8 items-center gap-1 font-medium hover:text-foreground">
          <X size={13} /> Clear
        </button>
      )}
    </div>
  );
}
