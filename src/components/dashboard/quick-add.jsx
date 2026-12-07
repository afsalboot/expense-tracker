"use client";

import { useState } from "react";
import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, PiggyBank, Plus, Repeat, Tags, Target, Wallet,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { FloatingActionButton, PrimaryButton } from "@/components/shared/form";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import { AccountForm } from "@/components/accounts/accounts-manager";
import { BudgetForm } from "@/components/budgets/budgets-manager";
import { CategoryForm } from "@/components/categories/categories-manager";
import { GoalForm } from "@/components/goals/goals-manager";
import { RecurringForm } from "@/components/recurring/recurring-manager";

const TRANSACTIONS = [
  { id: "expense", label: "Expense", icon: ArrowUpRight, tone: "bg-red-500/15 text-red-600 dark:text-red-400" },
  { id: "income", label: "Income", icon: ArrowDownLeft, tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  { id: "transfer", label: "Transfer", icon: ArrowLeftRight, tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400" },
];
const OTHERS = [
  { id: "account", label: "Account", title: "Add account", icon: Wallet, tone: "bg-violet-500/15 text-violet-600 dark:text-violet-400" },
  { id: "budget", label: "Budget", title: "Add budget", icon: PiggyBank, tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  { id: "goal", label: "Goal", title: "New goal", icon: Target, tone: "bg-pink-500/15 text-pink-600 dark:text-pink-400" },
  { id: "recurring", label: "Recurring", title: "Add recurring transaction", icon: Repeat, tone: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400" },
  { id: "category", label: "Category", title: "Add category", icon: Tags, tone: "bg-orange-500/15 text-orange-600 dark:text-orange-400" },
];

function Tile({ label, icon: Icon, tone, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-22 flex-col items-center justify-center gap-2 rounded-2xl border border-border p-2 text-xs font-medium transition active:scale-95 hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
    >
      <span className={`flex size-11 items-center justify-center rounded-full ${tone}`}>
        <Icon size={20} />
      </span>
      {label}
    </button>
  );
}

/**
 * Dashboard "add" entry point. Desktop (lg+): the usual Add transaction button.
 * Phones/tablets: the floating + opens a sheet with every form; picking one opens it here.
 */
export function QuickAdd({ accounts, categories, budgetCategories, month, currency }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [txType, setTxType] = useState(null); // null | "expense" | "income" | "transfer"
  const [form, setForm] = useState(null); // null | OTHERS[i].id
  const [desktopOpen, setDesktopOpen] = useState(false);
  const noAccounts = accounts.filter((a) => !a.archived).length === 0;

  const pick = (open) => () => {
    setMenuOpen(false);
    open();
  };
  const done = () => setForm(null);
  const current = OTHERS.find((o) => o.id === form);

  return (
    <>
      <PrimaryButton type="button" onClick={() => setDesktopOpen(true)} className="max-lg:hidden">
        <Plus size={16} /> Add transaction
      </PrimaryButton>
      <FloatingActionButton label="Quick add" onClick={() => setMenuOpen(true)} />

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" showCloseButton={false} className="gap-4 rounded-t-2xl p-4 pt-3 text-sm lg:hidden">
          <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
          <SheetTitle className="px-1 text-base font-semibold">Quick add</SheetTitle>

          <section className="space-y-2">
            <h3 className="px-1 text-xs font-medium text-muted-foreground">Transaction</h3>
            <div className="grid grid-cols-3 gap-2">
              {TRANSACTIONS.map((t) => (
                <Tile key={t.id} {...t} disabled={noAccounts} onClick={pick(() => setTxType(t.id))} />
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="px-1 text-xs font-medium text-muted-foreground">Create</h3>
            <div className="grid grid-cols-3 gap-2">
              {OTHERS.map((o) => (
                <Tile key={o.id} {...o} disabled={o.id === "recurring" && noAccounts} onClick={pick(() => setForm(o.id))} />
              ))}
            </div>
          </section>
        </SheetContent>
      </Sheet>

      <TransactionFormDialog
        open={desktopOpen || !!txType}
        onOpenChange={(o) => {
          if (!o) {
            setDesktopOpen(false);
            setTxType(null);
          }
        }}
        defaultType={txType ?? "expense"}
        accounts={accounts}
        categories={categories}
        currency={currency}
      />

      <Dialog open={!!form} onOpenChange={(o) => !o && done()}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{current?.title}</DialogTitle>
          </DialogHeader>
          {form === "account" && <AccountForm currency={currency} onDone={done} />}
          {form === "budget" && <BudgetForm categories={budgetCategories} month={month} currency={currency} onDone={done} />}
          {form === "goal" && <GoalForm currency={currency} onDone={done} />}
          {form === "recurring" && <RecurringForm accounts={accounts} categories={categories} currency={currency} onDone={done} />}
          {form === "category" && <CategoryForm defaultType="expense" onDone={done} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
