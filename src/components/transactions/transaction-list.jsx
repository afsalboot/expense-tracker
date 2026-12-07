"use client";

import { useState } from "react";
import { Pencil, Repeat, Trash2 } from "lucide-react";
import { cn } from "cn";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import { TxAmount, txTitle } from "@/components/transactions/transaction-row";
import { deleteTransaction, deleteTransactions } from "@/app/(dashboard)/transactions/actions";
import { formatDate } from "@/lib/format";
import { RowActions } from "@/components/shared/row-actions";

const iconBtn =
  "inline-flex size-8 max-lg:size-10 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground";

export function TransactionList({ rows, accounts, categories, currency }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [bulkOpen, setBulkOpen] = useState(false);

  // Drop selections that are no longer on this page (after filter/page changes).
  const visibleSelected = [...selected].filter((id) => rows.some((r) => r.id === id));
  const allChecked = rows.length > 0 && visibleSelected.length === rows.length;

  const toggle = (id) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)));

  return (
    <>
      {visibleSelected.length > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-border bg-muted px-4 py-2.5 text-sm">
          <span>{visibleSelected.length} selected</span>
          <div className="flex gap-2">
            <button className="font-medium text-muted-foreground hover:text-foreground" onClick={() => setSelected(new Set())}>
              Clear
            </button>
            <button className="inline-flex items-center gap-1.5 font-medium text-destructive" onClick={() => setBulkOpen(true)}>
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {/* Desktop table */}
        <table className="hidden w-full text-sm md:table">
          <thead className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="w-10 px-4 py-3">
                <input type="checkbox" aria-label="Select all" checked={allChecked} onChange={toggleAll} className="accent-primary" />
              </th>
              <th className="px-2 py-3 font-medium">Transaction</th>
              <th className="px-4 py-3 font-medium">Account</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 text-right font-medium">Amount</th>
              <th className="w-24 px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((tx) => (
              <tr key={tx.id} className={cn("transition-colors hover:bg-muted/40", selected.has(tx.id) && "bg-muted/60")}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select transaction"
                    checked={selected.has(tx.id)}
                    onChange={() => toggle(tx.id)}
                    className="accent-primary"
                  />
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center gap-3">
                    <CategoryIcon icon={tx.category?.icon} color={tx.category?.color} transfer={tx.type === "transfer"} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-medium">
                        {txTitle(tx)}
                        {tx.recurring_id && <Repeat size={12} className="text-muted-foreground" aria-label="Recurring" />}
                      </p>
                      {tx.note && <p className="max-w-xs truncate text-xs text-muted-foreground">{tx.note}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{tx.account?.name}</td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(tx.date)}</td>
                <td className="px-4 py-3 text-right">
                  <TxAmount tx={tx} currency={currency} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button className={iconBtn} aria-label="Edit" onClick={() => setEditing(tx)}>
                      <Pencil size={15} />
                    </button>
                    <button className={cn(iconBtn, "hover:text-destructive")} aria-label="Delete" onClick={() => setDeleting(tx)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Mobile list */}
        <ul className="divide-y divide-border md:hidden">
          {rows.map((tx) => (
            <li key={tx.id} className="flex min-h-16 items-center gap-3 py-3 pr-2 pl-4">
              <CategoryIcon icon={tx.category?.icon} color={tx.category?.color} transfer={tx.type === "transfer"} />
              <button className="min-w-0 flex-1 text-left" onClick={() => setEditing(tx)}>
                <p className="truncate text-sm font-medium">{txTitle(tx)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {formatDate(tx.date, "dd MMM")} · {tx.account?.name}
                  {tx.note ? ` · ${tx.note}` : ""}
                </p>
              </button>
              <TxAmount tx={tx} currency={currency} className="text-sm" />
              <RowActions
                label={`Actions for ${txTitle(tx)}`}
                className="-mr-2"
                actions={[
                  { label: "Edit", icon: Pencil, onClick: () => setEditing(tx) },
                  { label: "Delete", icon: Trash2, onClick: () => setDeleting(tx), destructive: true },
                ]}
              />
            </li>
          ))}
        </ul>
      </div>

      <TransactionFormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        transaction={editing}
        accounts={accounts}
        categories={categories}
        currency={currency}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete transaction?"
        description="This permanently removes the transaction and updates your balances."
        successMessage="Transaction deleted"
        onConfirm={() => deleteTransaction(deleting?.id)}
      />

      <ConfirmDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        title={`Delete ${visibleSelected.length} transactions?`}
        description="This permanently removes the selected transactions."
        successMessage="Transactions deleted"
        onConfirm={async () => {
          const result = await deleteTransactions(visibleSelected);
          if (!result?.error) setSelected(new Set());
          return result;
        }}
      />
    </>
  );
}
