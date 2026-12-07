import { getAllTransactions, parseTransactionFilters } from "@/lib/data";
import { todayISO } from "@/lib/format";

const escape = (value) => {
  if (typeof value === "number") return value.toFixed(2);
  const s = value == null ? "" : String(value);
  // Quote fields with separators/quotes/newlines and neutralise spreadsheet formulas.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const filters = parseTransactionFilters(params);
  const rows = await getAllTransactions(filters);

  const header = ["Date", "Type", "Category", "Account", "To account", "Amount", "Note"];
  const lines = rows.map((t) =>
    [
      t.date,
      t.type,
      t.category?.name ?? "",
      t.account?.name ?? "",
      t.transfer_account?.name ?? "",
      t.type === "expense" ? -t.amount : t.amount,
      t.note ?? "",
    ]
      .map(escape)
      .join(",")
  );

  // BOM so Excel opens UTF-8 (₹, names) correctly.
  const csv = "﻿" + [header.join(","), ...lines].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="spendwise-transactions-${todayISO()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
