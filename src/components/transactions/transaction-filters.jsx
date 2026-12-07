"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, Download, SlidersHorizontal, X } from "lucide-react";
import { cn } from "cn";
import { SelectInput, TextInput } from "@/components/shared/form";

const FILTER_KEYS = ["q", "type", "category", "account", "from", "to", "sort"];

export function TransactionFilters({ accounts, categories }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  // Start expanded on phones when filters (other than search) are already applied.
  const [open, setOpen] = useState(() => FILTER_KEYS.some((k) => k !== "q" && params.get(k)));

  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page"); // filters change the result set → back to page 1
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const value = (key) => params.get(key) ?? "";
  const exportParams = new URLSearchParams(params);
  exportParams.delete("page");
  const exportQuery = exportParams.toString();
  const type = value("type");
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));
  const activeCount = FILTER_KEYS.filter((k) => k !== "q" && params.get(k)).length;
  const visibleCategories = categories.filter((c) => !type || type === "transfer" || c.type === type);

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 max-lg:space-y-2 max-lg:rounded-none max-lg:border-0 max-lg:bg-transparent max-lg:p-0">
      <div className="flex gap-2">
        <form
          className="relative min-w-0 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: q.trim() });
          }}
        >
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <TextInput
            type="search"
            enterKeyHint="search"
            aria-label="Search notes"
            placeholder="Search notes… (press Enter)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onBlur={() => q.trim() !== value("q") && update({ q: q.trim() })}
            className="pl-9 max-lg:min-h-10 max-lg:rounded-full max-lg:border-transparent max-lg:bg-muted max-lg:py-2"
          />
        </form>
        {/* Phones/tablets: export the current results (desktop has the button in the page header). */}
        <a
          href={`/transactions/export${exportQuery ? `?${exportQuery}` : ""}`}
          aria-label="Export CSV"
          title="Export CSV"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-muted/70 lg:hidden"
        >
          <Download size={17} />
        </a>
        {/* Phones/tablets: filters fold away behind this button. */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="tx-filter-grid"
          aria-label={activeCount ? `Filters (${activeCount} active)` : "Filters"}
          className={cn(
            "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors lg:hidden",
            open ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/70"
          )}
        >
          <SlidersHorizontal size={17} />
          {activeCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 inline-flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground ring-2 ring-background">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      <div id="tx-filter-grid" className={cn("grid-cols-2 gap-2 lg:grid lg:grid-cols-6 lg:gap-3", open ? "grid" : "hidden")}>
        <SelectInput aria-label="Type" className="max-lg:order-1 max-lg:min-h-10 max-lg:py-2" value={type} onChange={(e) => update({ type: e.target.value, category: "" })}>
          <option value="">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
          <option value="transfer">Transfers</option>
        </SelectInput>

        <SelectInput
          aria-label="Category"
          className="max-lg:order-3 max-lg:min-h-10 max-lg:py-2"
          value={value("category")}
          disabled={type === "transfer"}
          onChange={(e) => update({ category: e.target.value })}
        >
          <option value="">All categories</option>
          {visibleCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {type ? "" : `(${c.type})`}
            </option>
          ))}
        </SelectInput>

        <SelectInput aria-label="Account" className="max-lg:order-4 max-lg:min-h-10 max-lg:py-2" value={value("account")} onChange={(e) => update({ account: e.target.value })}>
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
              {a.archived ? " (archived)" : ""}
            </option>
          ))}
        </SelectInput>

        <label className="min-w-0 max-lg:space-y-0.5 max-lg:order-5">
          <span className="block px-1 text-[11px] font-medium text-muted-foreground lg:sr-only">From</span>
          <TextInput type="date" className="max-lg:min-h-10 max-lg:py-2" aria-label="From date" value={value("from")} max={value("to") || undefined} onChange={(e) => update({ from: e.target.value })} />
        </label>
        <label className="min-w-0 max-lg:space-y-0.5 max-lg:order-6">
          <span className="block px-1 text-[11px] font-medium text-muted-foreground lg:sr-only">To</span>
          <TextInput type="date" className="max-lg:min-h-10 max-lg:py-2" aria-label="To date" value={value("to")} min={value("from") || undefined} onChange={(e) => update({ to: e.target.value })} />
        </label>

        <SelectInput aria-label="Sort" className="max-lg:order-2 max-lg:min-h-10 max-lg:py-2" value={value("sort") || "date_desc"} onChange={(e) => update({ sort: e.target.value === "date_desc" ? "" : e.target.value })}>
          <option value="date_desc">Newest first</option>
          <option value="date_asc">Oldest first</option>
          <option value="amount_desc">Highest amount</option>
          <option value="amount_asc">Lowest amount</option>
        </SelectInput>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setQ("");
            router.replace(pathname, { scroll: false });
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground max-lg:px-1"
        >
          <X size={14} /> Clear filters
        </button>
      )}
    </div>
  );
}
