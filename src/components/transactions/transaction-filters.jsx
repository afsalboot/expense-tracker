"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { SelectInput, TextInput } from "@/components/shared/form";

const FILTER_KEYS = ["q", "type", "category", "account", "from", "to", "sort"];

export function TransactionFilters({ accounts, categories }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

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
  const type = value("type");
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));
  const visibleCategories = categories.filter((c) => !type || type === "transfer" || c.type === type);

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <form
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: q.trim() });
        }}
      >
        <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
        <TextInput
          type="search"
          aria-label="Search notes"
          placeholder="Search notes… (press Enter)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onBlur={() => q.trim() !== value("q") && update({ q: q.trim() })}
          className="pl-9"
        />
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <SelectInput aria-label="Type" value={type} onChange={(e) => update({ type: e.target.value, category: "" })}>
          <option value="">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
          <option value="transfer">Transfers</option>
        </SelectInput>

        <SelectInput
          aria-label="Category"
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

        <SelectInput aria-label="Account" value={value("account")} onChange={(e) => update({ account: e.target.value })}>
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
              {a.archived ? " (archived)" : ""}
            </option>
          ))}
        </SelectInput>

        <TextInput type="date" aria-label="From date" value={value("from")} onChange={(e) => update({ from: e.target.value })} />
        <TextInput type="date" aria-label="To date" value={value("to")} onChange={(e) => update({ to: e.target.value })} />

        <SelectInput aria-label="Sort" value={value("sort") || "date_desc"} onChange={(e) => update({ sort: e.target.value === "date_desc" ? "" : e.target.value })}>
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
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <X size={14} /> Clear filters
        </button>
      )}
    </div>
  );
}
