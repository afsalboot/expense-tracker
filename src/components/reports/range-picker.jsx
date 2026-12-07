"use client";

import { usePathname, useRouter } from "next/navigation";
import { SelectInput, TextInput } from "@/components/shared/form";

export const RANGE_PRESETS = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "last_3", label: "Last 3 months" },
  { value: "last_6", label: "Last 6 months" },
  { value: "this_year", label: "This year" },
  { value: "last_12", label: "Last 12 months" },
  { value: "custom", label: "Custom range" },
];

export function RangePicker({ range, from, to }) {
  const router = useRouter();
  const pathname = usePathname();

  const go = (params) => router.replace(`${pathname}?${new URLSearchParams(params)}`, { scroll: false });

  return (
    <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
      <SelectInput
        aria-label="Date range"
        className="w-44 max-sm:w-full"
        value={range}
        onChange={(e) => (e.target.value === "custom" ? go({ range: "custom", from, to }) : go({ range: e.target.value }))}
      >
        {RANGE_PRESETS.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </SelectInput>
      {range === "custom" && (
        <>
          <TextInput type="date" aria-label="From" className="w-40 max-sm:min-w-0 max-sm:flex-1" value={from} max={to} onChange={(e) => e.target.value && go({ range, from: e.target.value, to })} />
          <span className="text-sm text-muted-foreground">to</span>
          <TextInput type="date" aria-label="To" className="w-40 max-sm:min-w-0 max-sm:flex-1" value={to} min={from} onChange={(e) => e.target.value && go({ range, from, to: e.target.value })} />
        </>
      )}
    </div>
  );
}
