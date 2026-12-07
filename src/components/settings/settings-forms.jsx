"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DangerButton, Field, FormError, PrimaryButton, SelectInput, TextInput } from "@/components/shared/form";
import { changePassword, resetData, updateProfile } from "@/app/(dashboard)/settings/actions";
import { CURRENCIES, formatCurrency } from "@/lib/format";

export function ProfileForm({ profile }) {
  const [values, setValues] = useState({ full_name: profile.full_name ?? "", currency: profile.currency });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await updateProfile(values);
    setSaving(false);
    if (result?.error) return setError(result.error);
    toast.success("Profile saved");
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="s-name">
          <TextInput id="s-name" required maxLength={80} value={values.full_name} onChange={(e) => setValues((v) => ({ ...v, full_name: e.target.value }))} />
        </Field>
        <Field label="Email" htmlFor="s-email" hint="Email can't be changed here.">
          <TextInput id="s-email" value={profile.email ?? ""} disabled readOnly />
        </Field>
      </div>
      <Field label="Currency" htmlFor="s-currency" hint={`Preview: ${formatCurrency(123456.78, values.currency)}`}>
        <SelectInput id="s-currency" value={values.currency} onChange={(e) => setValues((v) => ({ ...v, currency: e.target.value }))}>
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </SelectInput>
      </Field>
      <FormError>{error}</FormError>
      <PrimaryButton type="submit" loading={saving}>
        Save profile
      </PrimaryButton>
    </form>
  );
}

export function PasswordForm() {
  const [values, setValues] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await changePassword(values);
    setSaving(false);
    if (result?.error) return setError(result.error);
    setValues({ password: "", confirm: "" });
    toast.success("Password updated");
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" htmlFor="s-pw">
          <TextInput id="s-pw" type="password" autoComplete="new-password" minLength={8} required value={values.password} onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))} />
        </Field>
        <Field label="Confirm new password" htmlFor="s-pw2">
          <TextInput id="s-pw2" type="password" autoComplete="new-password" minLength={8} required value={values.confirm} onChange={(e) => setValues((v) => ({ ...v, confirm: e.target.value }))} />
        </Field>
      </div>
      <FormError>{error}</FormError>
      <PrimaryButton type="submit" loading={saving}>
        Update password
      </PrimaryButton>
    </form>
  );
}

export function DangerZone() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">
          Permanently delete all transactions, budgets, recurring items and goals. Accounts and categories are kept.
        </p>
        <DangerButton
          type="button"
          className="shrink-0"
          onClick={() => {
            setText("");
            setOpen(true);
          }}
        >
          Reset data
        </DangerButton>
      </div>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Reset all data?"
        description="This can't be undone. Type DELETE to confirm."
        confirmLabel="Delete everything"
        successMessage="All data deleted"
        onConfirm={() => resetData(text.trim())}
      >
        <TextInput aria-label="Type DELETE to confirm" placeholder="DELETE" value={text} onChange={(e) => setText(e.target.value)} />
      </ConfirmDialog>
    </>
  );
}
