"use client";

import { useState } from "react";
import { AlertCircle, CalendarClock, Hourglass, Pencil, Plus, Search, Target, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RowActions } from "@/components/shared/row-actions";
import { FilterChips, ListSummary, ListToolbar } from "@/components/shared/list-toolbar";
import {
  ColorPicker, Field, FormError, PrimaryButton, SecondaryButton, Segmented, SelectInput, AmountInput, TextInput, FloatingActionButton,
} from "@/components/shared/form";
import { EmptyState, ProgressBar } from "@/components/shared/page";
import { contributeToGoal, deleteGoal, saveGoal } from "@/app/(dashboard)/goals/actions";
import { COLORS } from "@/lib/constants";
import { daysUntil, formatCurrency, formatDate, percent } from "@/lib/format";
import { goalSchema, parse } from "@/lib/validations";

export function GoalForm({ goal, currency, onDone }) {
  const [values, setValues] = useState({
    name: goal?.name ?? "",
    target_amount: goal ? String(goal.target_amount) : "",
    saved_amount: goal?.saved_amount ? String(goal.saved_amount) : "",
    deadline: goal?.deadline ?? "",
    color: goal?.color ?? COLORS[3],
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e?.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    const input = { ...values, deadline: values.deadline || null };
    const check = parse(goalSchema, input);
    if (check.error) return setErrors(check.fieldErrors);
    setSaving(true);
    const result = await saveGoal(goal?.id ?? null, input);
    setSaving(false);
    if (result?.error) {
      setErrors(result.fieldErrors ?? {});
      return setFormError(result.error);
    }
    toast.success(goal ? "Goal updated" : "Goal created");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Goal name" htmlFor="g-name" error={errors.name}>
        <TextInput id="g-name" autoFocus placeholder="e.g. Emergency fund" value={values.name} onChange={set("name")} invalid={!!errors.name} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Target (${currency})`} htmlFor="g-target" error={errors.target_amount}>
          <AmountInput id="g-target" value={values.target_amount} onChange={set("target_amount")} invalid={!!errors.target_amount} />
        </Field>
        <Field label={`Already saved (${currency})`} htmlFor="g-saved" error={errors.saved_amount}>
          <AmountInput id="g-saved" value={values.saved_amount} onChange={set("saved_amount")} invalid={!!errors.saved_amount} />
        </Field>
      </div>
      <Field label="Target date (optional)" htmlFor="g-deadline" error={errors.deadline}>
        <TextInput id="g-deadline" type="date" value={values.deadline} onChange={set("deadline")} />
      </Field>
      <Field label="Color">
        <ColorPicker value={values.color} onChange={set("color")} />
      </Field>
      <FormError>{formError}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          {goal ? "Save changes" : "Create goal"}
        </PrimaryButton>
      </div>
    </form>
  );
}

function ContributeForm({ goal, currency, onDone }) {
  const [mode, setMode] = useState("add");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const n = Number(amount);
    if (!(n > 0)) return setError("Enter an amount greater than 0.");
    setSaving(true);
    const result = await contributeToGoal(goal.id, mode === "add" ? n : -n);
    setSaving(false);
    if (result?.error) return setError(result.error);
    toast.success(mode === "add" ? "Money added to goal" : "Money withdrawn");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="text-sm text-muted-foreground">
        Saved {formatCurrency(goal.saved_amount, currency)} of {formatCurrency(goal.target_amount, currency)}
      </p>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: "add", label: "Add money" },
          { value: "withdraw", label: "Withdraw" },
        ]}
      />
      <Field label={`Amount (${currency})`} htmlFor="c-amount" error={error}>
        <AmountInput id="c-amount" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} invalid={!!error} />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          {mode === "add" ? "Add" : "Withdraw"}
        </PrimaryButton>
      </div>
    </form>
  );
}

function GoalCard({ goal, currency, onEdit, onDelete, onContribute }) {
  const pct = percent(goal.saved_amount, goal.target_amount);
  const done = goal.saved_amount >= goal.target_amount;
  const days = daysUntil(goal.deadline);
  const remaining = Math.max(0, goal.target_amount - goal.saved_amount);
  const perMonth = days && days > 0 && !done ? remaining / Math.max(1, days / 30.44) : null;

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${goal.color}1f`, color: goal.color }}>
          {done ? <Trophy size={18} /> : <Target size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{goal.name}</p>
          {goal.deadline && (
            <p className={`flex items-center gap-1 text-xs ${days < 0 && !done ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}>
              <CalendarClock size={12} />
              {formatDate(goal.deadline)}
              {!done && days !== null && (days >= 0 ? ` · ${days} day${days === 1 ? "" : "s"} left` : " · overdue")}
            </p>
          )}
        </div>
        <RowActions
          label={`Actions for ${goal.name}`}
          className="max-lg:-mt-1.5 max-lg:-mr-2"
          actions={[
            { label: "Edit", icon: Pencil, onClick: onEdit },
            { label: "Delete", icon: Trash2, onClick: onDelete, destructive: true },
          ]}
        />
      </div>

      <div className="mt-5 flex items-end justify-between gap-2">
        <p className="text-xl font-bold tabular-nums">{formatCurrency(goal.saved_amount, currency)}</p>
        <p className="text-xs text-muted-foreground tabular-nums">of {formatCurrency(goal.target_amount, currency)}</p>
      </div>
      <ProgressBar className="mt-2" value={pct} color={goal.color} />
      <p className="mt-2 text-xs text-muted-foreground">
        {done
          ? "Goal reached 🎉"
          : `${pct}% · ${formatCurrency(remaining, currency)} to go${perMonth ? ` · save ${formatCurrency(perMonth, currency)}/month` : ""}`}
      </p>

      <div className="mt-4 flex gap-2">
        <SecondaryButton className="flex-1 py-2" onClick={() => onContribute(goal)}>
          <Plus size={14} /> Add / withdraw
        </SecondaryButton>
      </div>
    </div>
  );
}

const progress = (g) => (g.target_amount > 0 ? g.saved_amount / g.target_amount : 0);
const isDone = (g) => g.saved_amount >= g.target_amount;
const goalStatus = (g) => {
  if (isDone(g)) return "reached";
  const days = daysUntil(g.deadline);
  return days !== null && days < 0 ? "overdue" : "progress";
};
const byDeadline = (a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999");
const SORTS = {
  default: { label: "Default order", fn: () => 0 },
  deadline: { label: "Deadline: soonest", fn: byDeadline },
  progress_desc: { label: "Progress: most first", fn: (a, b) => progress(b) - progress(a) },
  progress_asc: { label: "Progress: least first", fn: (a, b) => progress(a) - progress(b) },
  target_desc: { label: "Target: highest", fn: (a, b) => b.target_amount - a.target_amount },
  name: { label: "Name (A–Z)", fn: (a, b) => a.name.localeCompare(b.name) },
};
const DEADLINES = {
  "": { label: "Any deadline", test: () => true },
  soon: { label: "Due in 30 days", test: (g) => { const d = daysUntil(g.deadline); return d !== null && d >= 0 && d <= 30; } },
  dated: { label: "Has a deadline", test: (g) => !!g.deadline },
  none: { label: "No deadline", test: (g) => !g.deadline },
};
const STATUS_CHIPS = [
  { value: "", label: "All", icon: Target },
  { value: "progress", label: "In progress", icon: Hourglass },
  { value: "reached", label: "Reached", icon: Trophy },
  { value: "overdue", label: "Overdue", icon: AlertCircle },
];

export function GoalsManager({ goals, currency }) {
  const [editing, setEditing] = useState(null);
  const [contributing, setContributing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [deadline, setDeadline] = useState("");
  const [sort, setSort] = useState("default");

  const totalSaved = goals.reduce((s, g) => s + g.saved_amount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.target_amount, 0);

  const query = q.trim().toLowerCase();
  const base = goals.filter((g) => (!query || g.name.toLowerCase().includes(query)) && DEADLINES[deadline].test(g));
  const shown = base.filter((g) => !status || goalStatus(g) === status).sort(SORTS[sort].fn);
  const filtered = Boolean(query || status || deadline || sort !== "default");
  const panelCount = (deadline ? 1 : 0) + (sort !== "default" ? 1 : 0);
  const shownSaved = shown.reduce((s, g) => s + g.saved_amount, 0);
  const shownTarget = shown.reduce((s, g) => s + g.target_amount, 0);
  const clear = () => {
    setQ("");
    setStatus("");
    setDeadline("");
    setSort("default");
  };

  const mobileSelect = "max-lg:min-h-10 max-lg:py-2";
  const filters = (mobile) => (
    <>
      <SelectInput aria-label="Deadline" className={mobile ? mobileSelect : "w-40"} value={deadline} onChange={(e) => setDeadline(e.target.value)}>
        {Object.entries(DEADLINES).map(([value, d]) => (
          <option key={value} value={value}>{d.label}</option>
        ))}
      </SelectInput>
      <SelectInput aria-label="Sort" className={mobile ? mobileSelect : "w-48"} value={sort} onChange={(e) => setSort(e.target.value)}>
        {Object.entries(SORTS).map(([value, s]) => (
          <option key={value} value={value}>{s.label}</option>
        ))}
      </SelectInput>
    </>
  );

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Saved <span className="font-semibold text-foreground">{formatCurrency(totalSaved, currency)}</span> of{" "}
        {formatCurrency(totalTarget, currency)} across {goals.length} goal{goals.length === 1 ? "" : "s"}
      </p>
      <FloatingActionButton label="New goal" onClick={() => setEditing("new")} />

      {goals.length === 0 ? (
        <>
          <div className="flex justify-end max-lg:hidden">
            <PrimaryButton type="button" onClick={() => setEditing("new")}>
              <Plus size={16} /> New goal
            </PrimaryButton>
          </div>
          <EmptyState icon={Target} title="No savings goals yet" description="Create a goal like an emergency fund, a trip or a new laptop and track your progress." />
        </>
      ) : (
        <>
          <ListToolbar
            query={q}
            onQueryChange={setQ}
            searchLabel="Search goals"
            placeholder="Search goals…"
            panelCount={panelCount}
            filters={filters}
            action={
              <PrimaryButton type="button" onClick={() => setEditing("new")}>
                <Plus size={16} /> New goal
              </PrimaryButton>
            }
            chips={
              <FilterChips
                label="Status"
                value={status}
                onChange={setStatus}
                options={STATUS_CHIPS.map((o) => ({ ...o, count: base.filter((g) => !o.value || goalStatus(g) === o.value).length }))}
              />
            }
          />

          <ListSummary filtered={filtered} onClear={clear}>
            {filtered ? `${shown.length} of ${goals.length} goals` : `${goals.length} goal${goals.length === 1 ? "" : "s"}`}
            {filtered && shown.length > 0 && ` · ${formatCurrency(shownSaved, currency)} of ${formatCurrency(shownTarget, currency)}`}
          </ListSummary>

          {shown.length === 0 ? (
            <EmptyState icon={Search} title="No matching goals" description="Try a different name, status or deadline.">
              <SecondaryButton onClick={clear}>Clear filters</SecondaryButton>
            </EmptyState>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((g) => (
                <GoalCard
                  key={g.id}
                  goal={g}
                  currency={currency}
                  onEdit={() => setEditing(g)}
                  onDelete={() => setDeleting(g)}
                  onContribute={setContributing}
                />
              ))}
            </div>
          )}
        </>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{editing === "new" ? "New goal" : "Edit goal"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <GoalForm key={editing === "new" ? "new" : editing.id} goal={editing === "new" ? null : editing} currency={currency} onDone={() => setEditing(null)} />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!contributing} onOpenChange={(o) => !o && setContributing(null)}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{contributing?.name}</DialogTitle>
          </DialogHeader>
          {contributing && <ContributeForm key={contributing.id} goal={contributing} currency={currency} onDone={() => setContributing(null)} />}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete "${deleting?.name ?? ""}"?`}
        description="This removes the goal and its progress."
        successMessage="Goal deleted"
        onConfirm={() => deleteGoal(deleting?.id)}
      />
    </>
  );
}
