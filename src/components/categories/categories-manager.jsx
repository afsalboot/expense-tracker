"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "cn";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CATEGORY_ICONS, CategoryIcon, ICON_NAMES } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RowActions } from "@/components/shared/row-actions";
import {
  ColorPicker, Field, FormError, PrimaryButton, SecondaryButton, Segmented, SelectInput, TextInput, FloatingActionButton,
} from "@/components/shared/form";
import { deleteCategory, saveCategory } from "@/app/(dashboard)/categories/actions";
import { COLORS } from "@/lib/constants";
import { categorySchema, parse } from "@/lib/validations";

export function CategoryForm({ category, defaultType, onDone }) {
  const [values, setValues] = useState({
    name: category?.name ?? "",
    type: category?.type ?? defaultType,
    icon: category?.icon ?? "circle",
    color: category?.color ?? COLORS[0],
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e?.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    const check = parse(categorySchema, values);
    if (check.error) return setErrors(check.fieldErrors);
    setSaving(true);
    const result = await saveCategory(category?.id ?? null, values);
    setSaving(false);
    if (result?.error) {
      setErrors(result.fieldErrors ?? {});
      return setFormError(result.error);
    }
    toast.success(category ? "Category updated" : "Category created");
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {!category && (
        <Segmented
          value={values.type}
          onChange={set("type")}
          options={[
            { value: "expense", label: "Expense" },
            { value: "income", label: "Income" },
          ]}
        />
      )}
      <div className="flex items-end gap-3">
        <CategoryIcon icon={values.icon} color={values.color} size="lg" />
        <Field label="Name" htmlFor="cat-name" error={errors.name} className="flex-1">
          <TextInput id="cat-name" autoFocus maxLength={40} placeholder="e.g. Groceries" value={values.name} onChange={set("name")} invalid={!!errors.name} />
        </Field>
      </div>
      <Field label="Icon">
        <div className="grid grid-cols-8 gap-1.5">
          {ICON_NAMES.map((name) => {
            const Icon = CATEGORY_ICONS[name];
            return (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={values.icon === name}
                onClick={() => set("icon")(name)}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-lg border transition",
                  values.icon === name ? "border-foreground bg-muted" : "border-transparent hover:bg-muted"
                )}
              >
                <Icon size={16} />
              </button>
            );
          })}
        </div>
      </Field>
      <Field label="Color">
        <ColorPicker value={values.color} onChange={set("color")} />
      </Field>
      <FormError>{formError}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <SecondaryButton onClick={onDone}>Cancel</SecondaryButton>
        <PrimaryButton type="submit" loading={saving}>
          {category ? "Save changes" : "Create category"}
        </PrimaryButton>
      </div>
    </form>
  );
}

export function CategoriesManager({ categories, usage }) {
  const [tab, setTab] = useState("expense");
  const [editing, setEditing] = useState(null); // null | "new" | category
  const [deleting, setDeleting] = useState(null);
  const [reassignTo, setReassignTo] = useState("");

  const list = categories.filter((c) => c.type === tab);
  const deletingUsage = deleting ? usage[deleting.id] ?? 0 : 0;
  const reassignOptions = deleting ? categories.filter((c) => c.type === deleting.type && c.id !== deleting.id) : [];

  return (
    <>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Segmented
          className="sm:w-72"
          value={tab}
          onChange={setTab}
          options={[
            { value: "expense", label: `Expense (${categories.filter((c) => c.type === "expense").length})` },
            { value: "income", label: `Income (${categories.filter((c) => c.type === "income").length})` },
          ]}
        />
        <PrimaryButton type="button" onClick={() => setEditing("new")} className="max-lg:hidden">
          <Plus size={16} /> Add category
        </PrimaryButton>
        <FloatingActionButton label="Add category" onClick={() => setEditing("new")} />
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <CategoryIcon icon={c.icon} color={c.color} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{c.name}</p>
              <p className="text-xs text-muted-foreground">
                {usage[c.id] ?? 0} use{(usage[c.id] ?? 0) === 1 ? "" : "s"}
              </p>
            </div>
            <RowActions
              label={`Actions for ${c.name}`}
              className="max-lg:-mr-2"
              actions={[
                { label: "Edit", icon: Pencil, onClick: () => setEditing(c) },
                {
                  label: "Delete",
                  icon: Trash2,
                  destructive: true,
                  onClick: () => {
                    setReassignTo("");
                    setDeleting(c);
                  },
                },
              ]}
            />
          </li>
        ))}
        {list.length === 0 && <li className="text-sm text-muted-foreground">No {tab} categories yet.</li>}
      </ul>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="gap-5 p-6 text-sm sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">{editing === "new" ? "Add category" : "Edit category"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <CategoryForm
              key={editing === "new" ? "new" : editing.id}
              category={editing === "new" ? null : editing}
              defaultType={tab}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete "${deleting?.name ?? ""}"?`}
        description={
          deletingUsage > 0
            ? `This category has ${deletingUsage} transaction or recurring use${deletingUsage === 1 ? "" : "s"}. Choose where to move them. Budgets for this category will be removed.`
            : "Budgets for this category will also be removed."
        }
        successMessage="Category deleted"
        onConfirm={() => {
          if (deletingUsage > 0 && !reassignTo) return { error: "Choose a category to move transactions to." };
          return deleteCategory(deleting?.id, reassignTo || null);
        }}
      >
        {deletingUsage > 0 && (
          <Field label="Move transactions to" htmlFor="reassign">
            <SelectInput id="reassign" value={reassignTo} onChange={(e) => setReassignTo(e.target.value)}>
              <option value="">Select category</option>
              {reassignOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </Field>
        )}
      </ConfirmDialog>
    </>
  );
}
