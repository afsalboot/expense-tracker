"use client";

import { useState } from "react";
import { Pause, Pencil, Play, Plus, Repeat, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RowActions } from "@/components/shared/row-actions";
import { FilterChips, ListSummary, ListToolbar } from "@/components/shared/list-toolbar";
import {
  Field, FormError, PrimaryButton, SecondaryButton, Segmented, SelectInput, TextArea, AmountInput, TextInput, FloatingActionButton,
} from "@/components/shared/form";
import { EmptyState } from "@/components/shared/page";
import { deleteRecurring, saveRecurring, setRecurringActive } from "@/app/(dashboard)/recurring/actions";
import { FREQUENCIES } from "@/lib/constants";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import { parse, recurringSchema } from "@/lib/validations";

const freqLabel = (f) => FREQUENCIES.find((x) => x.value === f)?.label ?? f;

export function RecurringForm({ item, accounts, categories, currency, onDone }) {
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
          <AmountInput id="r-amount" autoFocus value={values.amount} onChange={set("amount")} invalid={!!errors.amount} />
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

const title = (i) => i.note || i.category?.name || "";
const SORTS = {
  next: { label: "Next due", fn: (a, b) => Number(b.active) - Number(a.active) || a.next_run.localeCompare(b.next_run) },
  amount_desc: { label: "Amount: high to low", fn: (a, b) => b.amount - a.amount },
  amount_asc: { label: "Amount: low to high", fn: (a, b) => a.amount - b.amount },
  name: { label: "Name (A–Z)", fn: (a, b) => title(a).localeCompare(title(b)) },
};
const TYPES = [
  { value: "", label: "All types" },
  { value: "expense", label: "Expenses" },
  { value: "income", label: "Income" },
];

export function RecurringManager({ items, accounts, categories, currency }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [frequency, setFrequency] = useState("");
  const [sort, setSort] = useState("next");

  const monthlyCost = items
    .filter((i) => i.active && i.type === "expense")
    .reduce((s, i) => s + i.amount * { daily: 30.44, weekly: 4.35, monthly: 1, yearly: 1 / 12 }[i.frequency], 0);

  const query = q.trim().toLowerCase();
  const base = items.filter(
    (i) =>
      (!query || [i.note, i.category?.name, i.account?.name].some((t) => t?.toLowerCase().includes(query))) &&
      (!type || i.type === type) &&
      (!frequency || i.frequency === frequency)
  );
  const byStatus = (st) => (i) => !st || (st === "active" ? i.active : !i.active);
  const shown = base.filter(byStatus(status)).sort(SORTS[sort].fn);
  const filtered = Boolean(query || status || type || frequency || sort !== "next");
  const panelCount = (type ? 1 : 0) + (frequency ? 1 : 0) + (sort !== "next" ? 1 : 0);
  const clear = () => {
    setQ("");
    setStatus("");
    setType("");
    setFrequency("");
    setSort("next");
  };

  const toggle = async (item) => {
    const result = await setRecurringActive(item.id, !item.active);
    if (result?.error) toast.error(result.error);
    else toast.success(item.active ? "Paused" : "Resumed");
  };

  const mobileSelect = "max-lg:min-h-10 max-lg:py-2";
  const filters = (mobile) => (
    <>
      <SelectInput aria-label="Type" className={mobile ? mobileSelect : "w-36"} value={type} onChange={(e) => setType(e.target.value)}>
        {TYPES.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </SelectInput>
      <SelectInput aria-label="Frequency" className={mobile ? mobileSelect : "w-40"} value={frequency} onChange={(e) => setFrequency(e.target.value)}>
        <option value="">All frequencies</option>
        {FREQUENCIES.map((f) => (
          <option key={f.value} value={f.value}>{f.label}</option>
        ))}
      </SelectInput>
      <SelectInput aria-label="Sort" className={mobile ? `${mobileSelect} col-span-2` : "w-48"} value={sort} onChange={(e) => setSort(e.target.value)}>
        {Object.entries(SORTS).map(([value, s]) => (
          <option key={value} value={value}>{s.label}</option>
        ))}
      </SelectInput>
    </>
  );

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Active recurring expenses ≈ <span className="font-semibold text-foreground">{formatCurrency(monthlyCost, currency)}</span> / month
      </p>
      <FloatingActionButton label="Add recurring" onClick={() => setEditing("new")} disabled={accounts.length === 0} />

      {items.length === 0 ? (
        <>
          <div className="flex justify-end max-lg:hidden">
            <PrimaryButton type="button" onClick={() => setEditing("new")} disabled={accounts.length === 0}>
              <Plus size={16} /> Add recurring
            </PrimaryButton>
          </div>
          <EmptyState
            icon={Repeat}
            title="No recurring transactions"
            description="Add rent, salary, subscriptions and bills once. They'll be recorded automatically when they're due."
          />
        </>
      ) : (
        <>
          <ListToolbar
            query={q}
            onQueryChange={setQ}
            searchLabel="Search recurring"
            placeholder="Search note, category or account…"
            panelCount={panelCount}
            filters={filters}
            action={
              <PrimaryButton type="button" onClick={() => setEditing("new")} disabled={accounts.length === 0}>
                <Plus size={16} /> Add recurring
              </PrimaryButton>
            }
            chips={
              <FilterChips
                label="Status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: "", label: "All", icon: Repeat },
                  { value: "active", label: "Active", icon: Play },
                  { value: "paused", label: "Paused", icon: Pause },
                ].map((o) => ({ ...o, count: base.filter(byStatus(o.value)).length }))}
              />
            }
          />

          <ListSummary filtered={filtered} onClear={clear}>
            {filtered ? `${shown.length} of ${items.length} items` : `${items.length} recurring item${items.length === 1 ? "" : "s"}`}
          </ListSummary>

          {shown.length === 0 ? (
            <EmptyState icon={Search} title="No matching recurring items" description="Try a different search, status or frequency.">
              <SecondaryButton onClick={clear}>Clear filters</SecondaryButton>
            </EmptyState>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {shown.map((item) => (
                <li key={item.id} className={`flex items-center gap-3 px-4 py-4 max-sm:gap-2.5 max-sm:pr-2 ${item.active ? "" : "opacity-60"}`}>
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
                  <RowActions
                    label={`Actions for ${item.note || item.category?.name}`}
                    actions={[
                      { label: item.active ? "Pause" : "Resume", icon: item.active ? Pause : Play, onClick: () => toggle(item) },
                      { label: "Edit", icon: Pencil, onClick: () => setEditing(item) },
                      { label: "Delete", icon: Trash2, onClick: () => setDeleting(item), destructive: true },
                    ]}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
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
