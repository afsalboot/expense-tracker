"use client";

import { useState } from "react";
import { Copy, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Field, FormError, PrimaryButton, SecondaryButton, SelectInput, TextInput } from "@/components/shared/form";
import { EmptyState, ProgressBar, budgetColor } from "@/components/shared/page";
import { copyBudgets, deleteBudget, saveBudget } from "@/app/(dashboard)/budgets/actions";
import { formatCurrency, percent } from "@/lib/format";
import { budgetSchema, parse } from "@/lib/validations";

function BudgetForm({ budget, categories, month, currency, onDone }) {
  const [values, setValues] = useState({
    category_id: budget?.category_id ?? categories[0]?.id ?? "",
    amount: budget ? String(budget.amount) : "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const input = { ...values, month };
    const check = parse(budgetSchema, input);
    if (check.error) return setErrors(check.fieldErrors);
    setSaving(true);
    const result = await saveBudget(input);
    setSaving(false);
    if (result?.error) return setFormError(result.error);
    toast.success(budget ? "Budget updated" : "Budget created");
    onDone();
  };

  if (!budget && categories.length === 0) {
    return <p className="text-sm text-muted-foreground">Every expense category already has a budget this month.</p>;
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Category" htmlFor="b-cat" error={errors.category_id}>
        <SelectInput id="b-cat" value={values.category_id} onChange={set("category_id")} disabled={!!budget}>
          {(budget ? [budget.category] : categories).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label={`Monthly limit (${currency})`} htmlFor="b-amount" error={errors.amount}>
        <TextInput id="b-amount" type="number" step="0.01" min="0" autoFocus placeholder="0.00" value={values.amount} onChange={set("amount")} invalid={!!errors.amount} />
      </Field>
      <FormError>{formError}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          {budget ? "Save changes" : "Create budget"}
        </PrimaryButton>
      </div>
    </form>
  );
}

export function BudgetsManager({ budgets, expenseCategories, month, previousMonth, currency }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [copying, setCopying] = useState(false);

  const used = new Set(budgets.map((b) => b.category_id));
  const available = expenseCategories.filter((c) => !used.has(c.id));
  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalRatio = totalBudget > 0 ? totalSpent / totalBudget : 0;

  const copy = async () => {
    setCopying(true);
    const result = await copyBudgets(previousMonth, month);
    setCopying(false);
    if (result?.error) toast.error(result.error);
    else toast.success("Copied budgets from last month");
  };

  const btn = "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        <SecondaryButton onClick={copy} disabled={copying}>
          <Copy size={16} /> {copying ? "Copying…" : "Copy last month"}
        </SecondaryButton>
        <PrimaryButton type="button" onClick={() => setEditing("new")}>
          <Plus size={16} /> Add budget
        </PrimaryButton>
      </div>

      {budgets.length === 0 ? (
        <EmptyState icon={PiggyBank} title="No budgets this month" description="Set a monthly limit for your spending categories and track how you're doing." />
      ) : (
        <>
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-sm text-muted-foreground">Total spent</p>
                <p className="text-2xl font-bold tabular-nums">
                  {formatCurrency(totalSpent, currency)}
                  <span className="text-base font-normal text-muted-foreground"> / {formatCurrency(totalBudget, currency)}</span>
                </p>
              </div>
              <p className="text-sm font-medium" style={{ color: budgetColor(totalRatio) }}>
                {totalSpent > totalBudget
                  ? `${formatCurrency(totalSpent - totalBudget, currency)} over`
                  : `${formatCurrency(totalBudget - totalSpent, currency)} left`}
              </p>
            </div>
            <ProgressBar className="mt-4 h-2.5" value={totalRatio * 100} color={budgetColor(totalRatio)} />
          </div>

          <ul className="grid gap-4 md:grid-cols-2">
            {budgets.map((b) => (
              <li key={b.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-3">
                  <CategoryIcon icon={b.category?.icon} color={b.category?.color} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.category?.name}</p>
                    <p className="text-xs text-muted-foreground">{percent(b.spent, b.amount)}% used</p>
                  </div>
                  <button className={btn} aria-label="Edit" onClick={() => setEditing(b)}>
                    <Pencil size={15} />
                  </button>
                  <button className={`${btn} hover:text-destructive`} aria-label="Delete" onClick={() => setDeleting(b)}>
                    <Trash2 size={15} />
                  </button>
                </div>
                <ProgressBar className="mt-4" value={b.ratio * 100} color={budgetColor(b.ratio)} />
                <div className="mt-2 flex justify-between text-xs tabular-nums">
                  <span className="text-muted-foreground">
                    {formatCurrency(b.spent, currency)} of {formatCurrency(b.amount, currency)}
                  </span>
                  <span className="font-medium" style={{ color: budgetColor(b.ratio) }}>
                    {b.remaining >= 0 ? `${formatCurrency(b.remaining, currency)} left` : `${formatCurrency(-b.remaining, currency)} over`}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{editing === "new" ? "Add budget" : "Edit budget"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <BudgetForm
              key={editing === "new" ? "new" : editing.id}
              budget={editing === "new" ? null : editing}
              categories={available}
              month={month}
              currency={currency}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete budget?"
        description={`The ${deleting?.category?.name ?? ""} budget for this month will be removed. Transactions are not affected.`}
        successMessage="Budget deleted"
        onConfirm={() => deleteBudget(deleting?.id)}
      />
    </>
  );
}
