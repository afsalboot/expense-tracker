"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Field, FormError, PrimaryButton, Segmented, SecondaryButton, SelectInput, TextArea, AmountInput, TextInput, FloatingActionButton,
} from "@/components/shared/form";
import { saveTransaction } from "@/app/(dashboard)/transactions/actions";
import { parse, transactionSchema } from "@/lib/validations";
import { todayISO } from "@/lib/format";

const TYPES = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "transfer", label: "Transfer" },
];

const initialValues = (tx, accounts, defaultType = "expense") => ({
  type: tx?.type ?? defaultType,
  amount: tx ? String(tx.amount) : "",
  date: tx?.date ?? todayISO(),
  account_id: tx?.account_id ?? accounts[0]?.id ?? "",
  category_id: tx?.category_id ?? "",
  transfer_account_id: tx?.transfer_account_id ?? "",
  note: tx?.note ?? "",
});

function TransactionForm({ transaction, defaultType, accounts: allAccounts, categories, currency, onDone }) {
  // Archived accounts are hidden unless this transaction already uses them.
  const accounts = allAccounts.filter(
    (a) => !a.archived || a.id === transaction?.account_id || a.id === transaction?.transfer_account_id
  );
  const [values, setValues] = useState(() => initialValues(transaction, accounts, defaultType));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => {
    const value = e?.target ? e.target.value : e;
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const changeType = (type) => {
    setValues((v) => ({
      ...v,
      type,
      // A category only fits one type, so clear it when switching.
      category_id: categories.some((c) => c.id === v.category_id && c.type === type) ? v.category_id : "",
    }));
    setErrors({});
  };

  const typeCategories = categories.filter((c) => c.type === values.type);
  const isTransfer = values.type === "transfer";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const input = {
      ...values,
      category_id: isTransfer ? null : values.category_id || null,
      transfer_account_id: isTransfer ? values.transfer_account_id || null : null,
    };
    const check = parse(transactionSchema, input);
    if (check.error) {
      setErrors(check.fieldErrors);
      return;
    }

    setSaving(true);
    const result = await saveTransaction(transaction?.id ?? null, input);
    setSaving(false);

    if (result?.error) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error);
      return;
    }
    toast.success(transaction ? "Transaction updated" : "Transaction added");
    onDone();
  };

  if (accounts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        You need at least one account before adding transactions. Create one on the Accounts page.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Segmented value={values.type} onChange={changeType} options={TYPES} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Amount (${currency})`} htmlFor="tx-amount" error={errors.amount}>
          <AmountInput
            id="tx-amount"
            autoFocus
            value={values.amount}
            onChange={set("amount")}
            invalid={!!errors.amount}
          />
        </Field>
        <Field label="Date" htmlFor="tx-date" error={errors.date}>
          <TextInput id="tx-date" type="date" value={values.date} onChange={set("date")} invalid={!!errors.date} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={isTransfer ? "From account" : "Account"} htmlFor="tx-account" error={errors.account_id}>
          <SelectInput id="tx-account" value={values.account_id} onChange={set("account_id")} invalid={!!errors.account_id}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </SelectInput>
        </Field>

        {isTransfer ? (
          <Field label="To account" htmlFor="tx-to" error={errors.transfer_account_id}>
            <SelectInput
              id="tx-to"
              value={values.transfer_account_id}
              onChange={set("transfer_account_id")}
              invalid={!!errors.transfer_account_id}
            >
              <option value="">Select account</option>
              {accounts
                .filter((a) => a.id !== values.account_id)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </SelectInput>
          </Field>
        ) : (
          <Field label="Category" htmlFor="tx-category" error={errors.category_id}>
            <SelectInput
              id="tx-category"
              value={values.category_id}
              onChange={set("category_id")}
              invalid={!!errors.category_id}
            >
              <option value="">Select category</option>
              {typeCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </Field>
        )}
      </div>

      <Field label="Note" htmlFor="tx-note" error={errors.note}>
        <TextArea id="tx-note" placeholder="Optional description" maxLength={200} value={values.note} onChange={set("note")} />
      </Field>

      <FormError>{formError}</FormError>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          {transaction ? "Save changes" : "Add transaction"}
        </PrimaryButton>
      </div>
    </form>
  );
}

/** Controlled add/edit dialog. Remounts the form each time it opens. */
export function TransactionFormDialog({ open, onOpenChange, transaction, defaultType, accounts, categories, currency }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-5 p-6 text-sm sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            {transaction ? "Edit transaction" : "Add transaction"}
          </DialogTitle>
        </DialogHeader>
        {open && (
          <TransactionForm
            key={transaction?.id ?? "new"}
            transaction={transaction}
            defaultType={defaultType}
            accounts={accounts}
            categories={categories}
            currency={currency}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AddTransactionButton({ accounts, categories, currency, label = "Add transaction", floating = true }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {floating && <FloatingActionButton label={label} onClick={() => setOpen(true)} />}
      <PrimaryButton type="button" onClick={() => setOpen(true)} className={floating ? "max-lg:hidden" : undefined}>
        <Plus size={16} />
        {label}
      </PrimaryButton>
      <TransactionFormDialog
        open={open}
        onOpenChange={setOpen}
        accounts={accounts}
        categories={categories}
        currency={currency}
      />
    </>
  );
}
