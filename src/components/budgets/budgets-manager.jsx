"use client";

import { useState } from "react";
import { Copy, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RowActions } from "@/components/shared/row-actions";
import { Field, FormError, PrimaryButton, SecondaryButton, SelectInput, AmountInput, TextInput, FloatingActionButton } from "@/components/shared/form";
import { EmptyState, ProgressBar, budgetColor } from "@/components/shared/page";
import { copyBudgets, deleteBudget, saveBudget } from "@/app/(dashboard)/budgets/actions";
import { formatCurrency, formatDate, percent } from "@/lib/format";
import { budgetSchema, parse } from "@/lib/validations";

export function BudgetForm({ budget, categories, month, currency, onDone }) {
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
        <AmountInput id="b-amount" autoFocus value={values.amount} onChange={set("amount")} invalid={!!errors.amount} />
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

  const previousLabel = formatDate(previousMonth, "MMMM yyyy");

  const copy = async () => {
    setCopying(true);
    const result = await copyBudgets(previousMonth, month);
    setCopying(false);
    if (result?.error) toast.error(result.error);
    else toast.success(`Copied budgets from ${previousLabel}`);
  };


  return (
    <>
      {/* Desktop (lg+) toolbar. On phones, copying lives in the empty state / summary card below. */}
      <div className="flex flex-wrap justify-end gap-2 max-lg:hidden">
        <SecondaryButton onClick={copy} disabled={copying}>
          <Copy size={16} /> {copying ? "Copying…" : "Copy last month"}
        </SecondaryButton>
        <PrimaryButton type="button" onClick={() => setEditing("new")}>
          <Plus size={16} /> Add budget
        </PrimaryButton>
      </div>
      <FloatingActionButton label="Add budget" onClick={() => setEditing("new")} />

      {budgets.length === 0 ? (
        <EmptyState icon={PiggyBank} title="No budgets this month" description="Set a monthly limit for your spending categories and track how you're doing.">
          <div className="flex flex-col items-center gap-2 lg:hidden">
            <SecondaryButton onClick={copy} disabled={copying}>
              <Copy size={16} /> {copying ? "Copying…" : `Copy from ${previousLabel}`}
            </SecondaryButton>
            <p className="text-xs text-muted-foreground">or tap + to add one</p>
          </div>
        </EmptyState>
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
            <button
              type="button"
              onClick={copy}
              disabled={copying}
              className="mt-4 -mb-1 flex min-h-10 w-full items-center justify-center gap-2 border-t border-border pt-3 text-xs font-medium text-muted-foreground transition hover:text-foreground disabled:opacity-50 lg:hidden"
            >
              <Copy size={14} />
              {copying ? "Copying…" : `Copy missing budgets from ${previousLabel}`}
            </button>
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
                  <RowActions
                    label={`Actions for ${b.category?.name} budget`}
                    className="max-lg:-mr-2"
                    actions={[
                      { label: "Edit", icon: Pencil, onClick: () => setEditing(b) },
                      { label: "Delete", icon: Trash2, onClick: () => setDeleting(b), destructive: true },
                    ]}
                  />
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
