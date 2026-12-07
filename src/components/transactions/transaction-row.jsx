import { Repeat } from "lucide-react";
import { cn } from "cn";
import { CategoryIcon } from "@/components/shared/category-icon";
import { formatCurrency, formatDate } from "@/lib/format";

export const txTitle = (tx) =>
  tx.type === "transfer"
    ? `Transfer to ${tx.transfer_account?.name ?? "account"}`
    : tx.category?.name ?? "Uncategorised";

export function TxAmount({ tx, currency, className }) {
  const sign = tx.type === "income" ? "+" : tx.type === "expense" ? "−" : "";
  return (
    <span
      className={cn(
        "font-semibold tabular-nums whitespace-nowrap",
        tx.type === "income" && "text-emerald-600 dark:text-emerald-400",
        tx.type === "expense" && "text-red-600 dark:text-red-400",
        className
      )}
    >
      {sign}
      {formatCurrency(tx.amount, currency)}
    </span>
  );
}

/** Compact read-only row (dashboard, reports). */
export function TransactionRow({ tx, currency }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <CategoryIcon icon={tx.category?.icon} color={tx.category?.color} transfer={tx.type === "transfer"} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm font-medium">
          {txTitle(tx)}
          {tx.recurring_id && <Repeat size={12} className="shrink-0 text-muted-foreground" aria-label="Recurring" />}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {formatDate(tx.date)} · {tx.account?.name}
          {tx.note ? ` · ${tx.note}` : ""}
        </p>
      </div>
      <TxAmount tx={tx} currency={currency} className="text-sm" />
    </li>
  );
}
