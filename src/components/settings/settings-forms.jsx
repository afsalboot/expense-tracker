"use client";

import { useState } from "react";
import { ChevronRight, Coins, KeyRound, Mail, Palette, Pencil, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Field, FormError, PrimaryButton, SecondaryButton, SelectInput, TextInput } from "@/components/shared/form";
import { ThemeSegmented } from "@/components/layout/theme-toggle";
import { changePassword, resetData, updateProfile } from "@/app/(dashboard)/settings/actions";
import { CURRENCIES, formatCurrency } from "@/lib/format";

const initials = (name, email) =>
  (name || email || "?")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

function IconTile({ icon: Icon, tone }) {
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tone)}>
      <Icon size={18} />
    </span>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h2>
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">{children}</div>
    </section>
  );
}

/** One settings row: icon, title + description, and a control (or chevron when the row is a button). */
function Row({ icon, tone, title, description, children, onClick, destructive, stack }) {
  const body = (
    <>
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium", destructive && "text-red-600 dark:text-red-400")}>{title}</p>
        {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-muted/60 active:bg-muted">
        {body}
        <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
      </button>
    );
  }
  return (
    <div className={cn("flex min-h-16 items-center gap-3 px-4 py-3", stack && "max-sm:flex-wrap")}>
      {body}
      {children && <div className={cn("shrink-0", stack && "max-sm:w-full max-sm:pl-13")}>{children}</div>}
    </div>
  );
}

function NameForm({ profile, onDone }) {
  const [name, setName] = useState(profile.full_name ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const result = await updateProfile({ full_name: name, currency: profile.currency });
    setSaving(false);
    if (result?.error) return setError(result.error);
    toast.success("Name updated");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Full name" htmlFor="s-name">
        <TextInput id="s-name" required autoFocus maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <FormError>{error}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          Save
        </PrimaryButton>
      </div>
    </form>
  );
}

export function PasswordForm({ onDone }) {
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
    onDone?.();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="New password" htmlFor="s-pw" hint="At least 8 characters.">
        <TextInput id="s-pw" type="password" autoFocus autoComplete="new-password" minLength={8} required value={values.password} onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))} />
      </Field>
      <Field label="Confirm new password" htmlFor="s-pw2">
        <TextInput id="s-pw2" type="password" autoComplete="new-password" minLength={8} required value={values.confirm} onChange={(e) => setValues((v) => ({ ...v, confirm: e.target.value }))} />
      </Field>
      <FormError>{error}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onDone && <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>}
        <PrimaryButton type="submit" loading={saving}>
          Update password
        </PrimaryButton>
      </div>
    </form>
  );
}

export function SettingsView({ profile }) {
  const [dialog, setDialog] = useState(null); // null | "name" | "password"
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [currency, setCurrency] = useState(profile.currency);
  const close = () => setDialog(null);

  const changeCurrency = async (next) => {
    const previous = currency;
    setCurrency(next);
    const result = await updateProfile({ full_name: profile.full_name, currency: next });
    if (result?.error) {
      setCurrency(previous);
      toast.error(result.fieldErrors?.full_name ? "Add your name first, then change the currency." : result.error);
    } else toast.success(`Currency set to ${next}`);
  };

  return (
    <div className="space-y-6">
      {/* Profile card */}
      <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
          {initials(profile.full_name, profile.email)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{profile.full_name || "Add your name"}</p>
          <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
        </div>
        <button
          type="button"
          onClick={() => setDialog("name")}
          aria-label="Edit name"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition hover:bg-muted/70 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm sm:font-medium"
        >
          <Pencil size={16} />
          <span className="max-sm:sr-only">Edit</span>
        </button>
      </div>

      <Section title="Account">
        <Row icon={UserRound} tone="bg-violet-500/15 text-violet-600 dark:text-violet-400" title="Name" description={profile.full_name || "Not set"} onClick={() => setDialog("name")} />
        <Row icon={Mail} tone="bg-sky-500/15 text-sky-600 dark:text-sky-400" title="Email" description={`${profile.email ?? ""} · can't be changed`} />
      </Section>

      <Section title="Preferences">
        <Row icon={Coins} tone="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" title="Currency" description={`Preview: ${formatCurrency(123456.78, currency)}`} stack>
          <SelectInput aria-label="Currency" className="w-48 max-sm:w-full max-lg:min-h-10 max-lg:py-2" value={currency} onChange={(e) => changeCurrency(e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </SelectInput>
        </Row>
        <Row icon={Palette} tone="bg-amber-500/15 text-amber-600 dark:text-amber-400" title="Theme" description="Light, dark or match your device" stack>
          <ThemeSegmented className="max-sm:w-full" />
        </Row>
      </Section>

      <Section title="Security">
        <Row icon={KeyRound} tone="bg-cyan-500/15 text-cyan-600 dark:text-cyan-400" title="Change password" description="Update the password you sign in with" onClick={() => setDialog("password")} />
      </Section>

      <Section title="Danger zone">
        <Row
          icon={Trash2}
          tone="bg-red-500/15 text-red-600 dark:text-red-400"
          title="Reset data"
          description="Delete all transactions, budgets, recurring items and goals"
          destructive
          onClick={() => {
            setConfirmText("");
            setResetOpen(true);
          }}
        />
      </Section>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && close()}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{dialog === "password" ? "Change password" : "Edit name"}</DialogTitle>
          </DialogHeader>
          {dialog === "name" && <NameForm profile={profile} onDone={close} />}
          {dialog === "password" && <PasswordForm onDone={close} />}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset all data?"
        description="Accounts and categories are kept. This can't be undone. Type DELETE to confirm."
        confirmLabel="Delete everything"
        successMessage="All data deleted"
        onConfirm={() => resetData(confirmText.trim())}
      >
        <TextInput aria-label="Type DELETE to confirm" placeholder="DELETE" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
      </ConfirmDialog>
    </div>
  );
}
