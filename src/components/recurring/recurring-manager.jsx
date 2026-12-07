"use client";

import { useState } from "react";
import { Pause, Pencil, Play, Plus, Repeat, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  Field, FormError, PrimaryButton, SecondaryButton, Segmented, SelectInput, TextArea, TextInput,
} from "@/components/shared/form";
import { EmptyState } from "@/components/shared/page";
import { deleteRecurring, saveRecurring, setRecurringActive } from "@/app/(dashboard)/recurring/actions";
import { FREQUENCIES } from "@/lib/constants";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import { parse, recurringSchema } from "@/lib/validations";

const freqLabel = (f) => FREQUENCIES.find((x) => x.value === f)?.label ?? f;

function RecurringForm({ item, accounts, categories, currency, onDone }) {
  const [values, setValues] = useState({
    type: item?.type ?? "expense",
    amount: item ? String(item.amount) : "",
    account_id: item?.account_id ?? accounts[0]?.id ?? "",
    category_id: item?.category_id ?? "",
    frequency: item?.frequency ?? "monthly",
    start_date: item?.start_date ?? todayISO(),
    end_date: item?.end_date ?? "",
    note: item?.note ?? "",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e?.target ? e.target.value : e }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const input = { ...values, end_date: values.end_date || null };
    const check = parse(recurringSchema, input);
    if (check.error) return setErrors(check.fieldErrors);
    setSaving(true);
    const result = await saveRecurring(item?.id ?? null, input);
    setSaving(false);
    if (result?.error) {
      setErrors(result.fieldErrors ?? {});
      return setFormError(result.error);
    }
    toast.success(item ? "Recurring transaction updated" : "Recurring transaction created");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Segmented
        value={values.type}
        onChange={(t) => setValues((v) => ({ ...v, type: t, category_id: "" }))}
        options={[
          { value: "expense", label: "Expense" },
          { value: "income", label: "Income" },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Amount (${currency})`} htmlFor="r-amount" error={errors.amount}>
          <TextInput id="r-amount" type="number" step="0.01" min="0" autoFocus placeholder="0.00" value={values.amount} onChange={set("amount")} invalid={!!errors.amount} />
        </Field>
        <Field label="Repeats" htmlFor="r-freq">
          <SelectInput id="r-freq" value={values.frequency} onChange={set("frequency")}>
            {FREQUENCIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Account" htmlFor="r-account" error={errors.account_id}>
          <SelectInput id="r-account" value={values.account_id} onChange={set("account_id")}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Category" htmlFor="r-cat" error={errors.category_id}>
          <SelectInput id="r-cat" value={values.category_id} onChange={set("category_id")} invalid={!!errors.category_id}>
            <option value="">Select category</option>
            {categories
              .filter((c) => c.type === values.type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </SelectInput>
        </Field>
        <Field label="Starts on" htmlFor="r-start" error={errors.start_date} hint="Past dates are back-filled up to today.">
          <TextInput id="r-start" type="date" value={values.start_date} onChange={set("start_date")} />
        </Field>
        <Field label="Ends on (optional)" htmlFor="r-end" error={errors.end_date}>
          <TextInput id="r-end" type="date" value={values.end_date} onChange={set("end_date")} />
        </Field>
      </div>
      <Field label="Note" htmlFor="r-note">
        <TextArea id="r-note" placeholder="e.g. Netflix subscription" maxLength={200} value={values.note} onChange={set("note")} />
      </Field>
      <FormError>{formError}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          {item ? "Save changes" : "Create"}
        </PrimaryButton>
      </div>
    </form>
  );
}

export function RecurringManager({ items, accounts, categories, currency }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const monthlyCost = items
    .filter((i) => i.active && i.type === "expense")
    .reduce((s, i) => s + i.amount * { daily: 30.44, weekly: 4.35, monthly: 1, yearly: 1 / 12 }[i.frequency], 0);

  const toggle = async (item) => {
    const result = await setRecurringActive(item.id, !item.active);
    if (result?.error) toast.error(result.error);
    else toast.success(item.active ? "Paused" : "Resumed");
  };

  const btn = "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">
          Active recurring expenses ≈ <span className="font-semibold text-foreground">{formatCurrency(monthlyCost, currency)}</span> / month
        </p>
        <PrimaryButton type="button" onClick={() => setEditing("new")} disabled={accounts.length === 0}>
          <Plus size={16} /> Add recurring
        </PrimaryButton>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring transactions"
          description="Add rent, salary, subscriptions and bills once. They'll be recorded automatically when they're due."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {items.map((item) => (
            <li key={item.id} className={`flex flex-wrap items-center gap-3 px-4 py-4 sm:flex-nowrap ${item.active ? "" : "opacity-60"}`}>
              <CategoryIcon icon={item.category?.icon} color={item.category?.color} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{item.note || item.category?.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {freqLabel(item.frequency)} · {item.category?.name} · {item.account?.name}
                </p>
              </div>
              <div className="text-right">
                <p className={`font-semibold tabular-nums ${item.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                  {item.type === "income" ? "+" : "−"}
                  {formatCurrency(item.amount, currency)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.active ? `Next: ${formatDate(item.next_run)}` : item.end_date && item.next_run > item.end_date ? "Ended" : "Paused"}
                </p>
              </div>
              <div className="flex">
                <button className={btn} aria-label={item.active ? "Pause" : "Resume"} onClick={() => toggle(item)}>
                  {item.active ? <Pause size={15} /> : <Play size={15} />}
                </button>
                <button className={btn} aria-label="Edit" onClick={() => setEditing(item)}>
                  <Pencil size={15} />
                </button>
                <button className={`${btn} hover:text-destructive`} aria-label="Delete" onClick={() => setDeleting(item)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{editing === "new" ? "Add recurring transaction" : "Edit recurring transaction"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <RecurringForm
              key={editing === "new" ? "new" : editing.id}
              item={editing === "new" ? null : editing}
              accounts={accounts}
              categories={categories}
              currency={currency}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete recurring transaction?"
        description="Future occurrences stop. Transactions already recorded are kept."
        successMessage="Recurring transaction deleted"
        onConfirm={() => deleteRecurring(deleting?.id)}
      />
    </>
  );
}
