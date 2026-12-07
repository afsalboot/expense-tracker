"use client";

import { useState } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Banknote, CreditCard, Landmark, Pencil, Plus, Smartphone, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  ColorPicker, Field, FormError, PrimaryButton, SecondaryButton, SelectInput, TextInput,
} from "@/components/shared/form";
import { EmptyState } from "@/components/shared/page";
import { deleteAccount, saveAccount, setAccountArchived } from "@/app/(dashboard)/accounts/actions";
import { ACCOUNT_TYPES, COLORS } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { accountSchema, parse } from "@/lib/validations";

const TYPE_ICONS = { cash: Banknote, bank: Landmark, card: CreditCard, wallet: Smartphone };
const typeLabel = (t) => ACCOUNT_TYPES.find((a) => a.value === t)?.label ?? t;

function AccountForm({ account, currency, onDone }) {
  const [values, setValues] = useState({
    name: account?.name ?? "",
    type: account?.type ?? "bank",
    opening_balance: account ? String(account.opening_balance) : "0",
    color: account?.color ?? COLORS[6],
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e?.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    const check = parse(accountSchema, values);
    if (check.error) return setErrors(check.fieldErrors);
    setSaving(true);
    const result = await saveAccount(account?.id ?? null, values);
    setSaving(false);
    if (result?.error) {
      setErrors(result.fieldErrors ?? {});
      return setFormError(result.error);
    }
    toast.success(account ? "Account updated" : "Account created");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Account name" htmlFor="acc-name" error={errors.name}>
        <TextInput id="acc-name" autoFocus placeholder="e.g. HDFC Savings" value={values.name} onChange={set("name")} invalid={!!errors.name} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type" htmlFor="acc-type">
          <SelectInput id="acc-type" value={values.type} onChange={set("type")}>
            {ACCOUNT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field
          label={`Opening balance (${currency})`}
          htmlFor="acc-opening"
          error={errors.opening_balance}
          hint={values.type === "card" ? "Use a negative number for an outstanding card balance." : undefined}
        >
          <TextInput id="acc-opening" type="number" step="0.01" value={values.opening_balance} onChange={set("opening_balance")} invalid={!!errors.opening_balance} />
        </Field>
      </div>
      <Field label="Color">
        <ColorPicker value={values.color} onChange={set("color")} />
      </Field>
      <FormError>{formError}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          {account ? "Save changes" : "Create account"}
        </PrimaryButton>
      </div>
    </form>
  );
}

function AccountCard({ account, currency, onEdit, onDelete }) {
  const Icon = TYPE_ICONS[account.type] ?? Wallet;
  const toggleArchive = async () => {
    const result = await setAccountArchived(account.id, !account.archived);
    if (result?.error) toast.error(result.error);
    else toast.success(account.archived ? "Account restored" : "Account archived");
  };
  const btn = "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <div className={`rounded-2xl border border-border bg-card p-5 ${account.archived ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${account.color}1f`, color: account.color }}>
            <Icon size={18} />
          </span>
          <div>
            <p className="font-semibold">{account.name}</p>
            <p className="text-xs text-muted-foreground">
              {typeLabel(account.type)}
              {account.archived ? " · Archived" : ""}
            </p>
          </div>
        </div>
        <div className="flex">
          <button className={btn} aria-label="Edit" onClick={onEdit}>
            <Pencil size={15} />
          </button>
          <button className={btn} aria-label={account.archived ? "Restore" : "Archive"} onClick={toggleArchive}>
            {account.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
          </button>
          <button className={`${btn} hover:text-destructive`} aria-label="Delete" onClick={onDelete}>
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      <p className={`mt-5 text-2xl font-bold tabular-nums ${account.balance < 0 ? "text-red-600 dark:text-red-400" : ""}`}>
        {formatCurrency(account.balance, currency)}
      </p>
      <Link href={`/transactions?account=${account.id}`} className="mt-1 inline-block text-xs font-medium text-muted-foreground hover:text-foreground">
        View transactions →
      </Link>
    </div>
  );
}

export function AccountsManager({ accounts, currency }) {
  const [editing, setEditing] = useState(null); // null | "new" | account
  const [deleting, setDeleting] = useState(null);
  const active = accounts.filter((a) => !a.archived);
  const archived = accounts.filter((a) => a.archived);

  return (
    <>
      <div className="flex justify-end">
        <PrimaryButton type="button" onClick={() => setEditing("new")}>
          <Plus size={16} /> Add account
        </PrimaryButton>
      </div>

      {active.length === 0 ? (
        <EmptyState icon={Wallet} title="No active accounts" description="Add a cash, bank, card or wallet account to start tracking balances." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {active.map((a) => (
            <AccountCard key={a.id} account={a} currency={currency} onEdit={() => setEditing(a)} onDelete={() => setDeleting(a)} />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Archived</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {archived.map((a) => (
              <AccountCard key={a.id} account={a} currency={currency} onEdit={() => setEditing(a)} onDelete={() => setDeleting(a)} />
            ))}
          </div>
        </section>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{editing === "new" ? "Add account" : "Edit account"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <AccountForm
              key={editing === "new" ? "new" : editing.id}
              account={editing === "new" ? null : editing}
              currency={currency}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete "${deleting?.name ?? ""}"?`}
        description="Accounts with transactions can't be deleted. Archive them instead to hide them while keeping history."
        successMessage="Account deleted"
        onConfirm={() => deleteAccount(deleting?.id)}
      />
    </>
  );
}
