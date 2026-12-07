"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive, ArchiveRestore, Banknote, CreditCard, Landmark, Pencil, Plus, Search, Smartphone, Trash2, Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RowActions } from "@/components/shared/row-actions";
import { FilterChips, ListSummary, ListToolbar } from "@/components/shared/list-toolbar";
import {
  ColorPicker, Field, FormError, PrimaryButton, SecondaryButton, SelectInput, AmountInput, TextInput, FloatingActionButton,
} from "@/components/shared/form";
import { EmptyState } from "@/components/shared/page";
import { deleteAccount, saveAccount, setAccountArchived } from "@/app/(dashboard)/accounts/actions";
import { ACCOUNT_TYPES, COLORS } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { accountSchema, parse } from "@/lib/validations";

const TYPE_ICONS = { cash: Banknote, bank: Landmark, card: CreditCard, wallet: Smartphone };
const typeLabel = (t) => ACCOUNT_TYPES.find((a) => a.value === t)?.label ?? t;

export function AccountForm({ account, currency, onDone }) {
  const [values, setValues] = useState({
    name: account?.name ?? "",
    type: account?.type ?? "bank",
    opening_balance: account?.opening_balance ? String(account.opening_balance) : "",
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
          <AmountInput id="acc-opening" allowNegative value={values.opening_balance} onChange={set("opening_balance")} invalid={!!errors.opening_balance} />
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
        <RowActions
          label={`Actions for ${account.name}`}
          className="max-lg:-mt-1.5 max-lg:-mr-2"
          actions={[
            { label: "Edit", icon: Pencil, onClick: onEdit },
            { label: account.archived ? "Restore" : "Archive", icon: account.archived ? ArchiveRestore : Archive, onClick: toggleArchive },
            { label: "Delete", icon: Trash2, onClick: onDelete, destructive: true },
          ]}
        />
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

const SORTS = {
  default: { label: "Date added", fn: () => 0 },
  balance_desc: { label: "Balance: high to low", fn: (a, b) => b.balance - a.balance },
  balance_asc: { label: "Balance: low to high", fn: (a, b) => a.balance - b.balance },
  name: { label: "Name (A–Z)", fn: (a, b) => a.name.localeCompare(b.name) },
};
const STATUSES = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
];
const SHORT_TYPE = { cash: "Cash", bank: "Bank", card: "Card", wallet: "Wallet" };

export function AccountsManager({ accounts, currency }) {
  const [editing, setEditing] = useState(null); // null | "new" | account
  const [deleting, setDeleting] = useState(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("default");

  const query = q.trim().toLowerCase();
  const matches = accounts
    .filter((a) => (!query || a.name.toLowerCase().includes(query)) && (!type || a.type === type))
    .sort(SORTS[sort].fn);
  const active = status === "archived" ? [] : matches.filter((a) => !a.archived);
  const archived = status === "active" ? [] : matches.filter((a) => a.archived);
  const shown = active.length + archived.length;
  const shownTotal = active.reduce((s, a) => s + a.balance, 0);
  const filtered = Boolean(query || type || status !== "all" || sort !== "default");
  const panelCount = (status !== "all" ? 1 : 0) + (sort !== "default" ? 1 : 0);
  const typeCount = (t) => accounts.filter((a) => !t || a.type === t).length;
  const clear = () => {
    setQ("");
    setType("");
    setStatus("all");
    setSort("default");
  };

  const statusSelect = (className) => (
    <SelectInput aria-label="Status" className={className} value={status} onChange={(e) => setStatus(e.target.value)}>
      {STATUSES.map((s) => (
        <option key={s.value} value={s.value}>{s.label}</option>
      ))}
    </SelectInput>
  );
  const sortSelect = (className) => (
    <SelectInput aria-label="Sort" className={className} value={sort} onChange={(e) => setSort(e.target.value)}>
      {Object.entries(SORTS).map(([value, s]) => (
        <option key={value} value={value}>{s.label}</option>
      ))}
    </SelectInput>
  );
  const card = (a) => (
    <AccountCard key={a.id} account={a} currency={currency} onEdit={() => setEditing(a)} onDelete={() => setDeleting(a)} />
  );

  return (
    <>
      <FloatingActionButton label="Add account" onClick={() => setEditing("new")} />

      {accounts.length === 0 ? (
        <>
          <div className="flex justify-end max-lg:hidden">
            <PrimaryButton type="button" onClick={() => setEditing("new")}>
              <Plus size={16} /> Add account
            </PrimaryButton>
          </div>
          <EmptyState icon={Wallet} title="No accounts yet" description="Add a cash, bank, card or wallet account to start tracking balances." />
        </>
      ) : (
        <>
          <ListToolbar
            query={q}
            onQueryChange={setQ}
            searchLabel="Search accounts"
            placeholder="Search accounts…"
            panelCount={panelCount}
            filters={(mobile) => (
              <>
                {statusSelect(mobile ? "max-lg:min-h-10 max-lg:py-2" : "w-40")}
                {sortSelect(mobile ? "max-lg:min-h-10 max-lg:py-2" : "w-52")}
              </>
            )}
            action={
              <PrimaryButton type="button" onClick={() => setEditing("new")}>
                <Plus size={16} /> Add account
              </PrimaryButton>
            }
            chips={
              <FilterChips
                label="Account type"
                value={type}
                onChange={setType}
                options={[{ value: "", label: "All" }, ...ACCOUNT_TYPES.map((t) => ({ value: t.value, label: SHORT_TYPE[t.value] }))].map((t) => ({
                  ...t,
                  icon: t.value ? TYPE_ICONS[t.value] : Wallet,
                  count: typeCount(t.value),
                }))}
              />
            }
          />

          <ListSummary filtered={filtered} onClear={clear}>
            {filtered ? `${shown} of ${accounts.length} accounts` : `${accounts.length} account${accounts.length === 1 ? "" : "s"}`}
            {active.length > 0 && ` · ${formatCurrency(shownTotal, currency)}`}
          </ListSummary>

          {shown === 0 ? (
            <EmptyState icon={Search} title="No matching accounts" description="Try a different name, type or status.">
              <SecondaryButton onClick={clear}>Clear filters</SecondaryButton>
            </EmptyState>
          ) : (
            <>
              {active.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{active.map(card)}</div>}
              {archived.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-semibold text-muted-foreground">Archived</h2>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{archived.map(card)}</div>
                </section>
              )}
            </>
          )}
        </>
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
