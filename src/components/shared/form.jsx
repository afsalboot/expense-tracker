"use client";

import { cn } from "cn";
import { Children, Fragment, isValidElement } from "react";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown, Loader2, Plus } from "lucide-react";
import { COLORS } from "@/lib/constants";

const control =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive max-lg:min-h-11 max-lg:text-base";

export function Field({ label, htmlFor, error, hint, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ className, invalid, ...props }) {
  return <input aria-invalid={invalid || undefined} className={cn(control, className)} {...props} />;
}

/**
 * Money input: plain text with the decimal keypad on phones. No spinner arrows, no
 * scroll-wheel changes, and only digits and one decimal point (plus a leading minus
 * when allowNegative) can be typed. Empty means 0.
 */
export function AmountInput({ allowNegative = false, onChange, placeholder = "0.00", ...props }) {
  const pattern = allowNegative ? /^-?\d*\.?\d{0,2}$/ : /^\d*\.?\d{0,2}$/;
  return (
    <TextInput
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder={placeholder}
      onChange={(e) => {
        const v = e.target.value.replace(/,/g, "").trim();
        if (pattern.test(v)) onChange({ ...e, target: { ...e.target, value: v } });
      }}
      {...props}
    />
  );
}

export function TextArea({ className, invalid, ...props }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      rows={2}
      className={cn(control, "resize-none", className)}
      {...props}
    />
  );
}

const EMPTY = "__empty__"; // Base UI treats "" as "no value", so map it to a sentinel.
const textOf = (node) =>
  node == null || typeof node === "boolean"
    ? ""
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : typeof node === "object"
        ? textOf(node.props?.children)
        : String(node);
const optionsOf = (children) =>
  Children.toArray(children).flatMap((child) =>
    !isValidElement(child)
      ? []
      : child.type === Fragment
        ? optionsOf(child.props.children)
        : child.type === "option"
          ? [{ value: String(child.props.value ?? textOf(child.props.children)), label: textOf(child.props.children), disabled: child.props.disabled }]
          : []
  );

/**
 * Dropdown with the app's own popup (same look on every page, desktop and phone).
 * Drop-in for a native <select>: takes <option> children, value and onChange(e) with e.target.value.
 */
export function SelectInput({ className, invalid, children, value, onChange, disabled, id, ...props }) {
  const options = optionsOf(children);
  const toInner = (v) => (v === "" || v == null ? EMPTY : String(v));
  const items = options.map((o) => ({ ...o, value: toInner(o.value) }));
  const current = toInner(value);
  const placeholder = current === EMPTY && options.some((o) => o.value === "");

  return (
    <Select.Root
      items={items}
      value={current}
      disabled={disabled}
      onValueChange={(v) => {
        const next = v === EMPTY || v == null ? "" : v;
        onChange?.({ target: { value: next, id }, currentTarget: { value: next, id } });
      }}
    >
      <Select.Trigger
        id={id}
        aria-invalid={invalid || undefined}
        className={cn(
          control,
          "group flex cursor-pointer items-center justify-between gap-2 text-left data-popup-open:ring-2 data-popup-open:ring-ring",
          placeholder && "text-muted-foreground",
          className
        )}
        {...props}
      >
        <Select.Value className="min-w-0 flex-1 truncate" />
        <Select.Icon className="shrink-0 text-muted-foreground transition-transform group-data-popup-open:rotate-180">
          <ChevronDown size={16} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-50 outline-none">
          <Select.Popup className="max-h-[min(20rem,var(--available-height))] w-(--anchor-width) min-w-40 origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-xl shadow-black/20 outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <Select.List>
              {items.map((o) => (
                <Select.Item
                  key={o.value}
                  value={o.value}
                  disabled={o.disabled}
                  className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-muted data-selected:font-medium max-lg:min-h-11 max-lg:text-base"
                >
                  <Select.ItemText className="min-w-0 flex-1 truncate">{o.label}</Select.ItemText>
                  <Select.ItemIndicator className="shrink-0 text-primary">
                    <Check size={16} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
      {children}
    </div>
  );
}

export function PrimaryButton({ loading, children, className, ...props }) {
  return (
    <button
      disabled={loading || props.disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 max-lg:min-h-11 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className, ...props }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 max-lg:min-h-11 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function DangerButton({ loading, children, className, ...props }) {
  return (
    <button
      disabled={loading || props.disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2.5 max-lg:min-h-11 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function ColorPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2 max-lg:gap-3" role="radiogroup" aria-label="Color">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onChange(c)}
          className={cn(
            "size-7 rounded-full ring-offset-2 max-lg:size-9 ring-offset-background transition",
            value === c ? "ring-2 ring-foreground" : "hover:scale-110"
          )}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  );
}

/** Pill-style segmented control. options: [{ value, label }] */
export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cn("grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition max-lg:min-h-10",
            value === o.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Round floating "add" button for phones and tablets (hidden from lg up, where
 * the page's normal button is shown instead). Sits just above the bottom nav.
 */
export function FloatingActionButton({ label, onClick, disabled, icon: Icon = Plus }) {
  return (
    <button
      type="button"
      data-fab
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="fixed right-4 z-40 inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/25 transition active:scale-95 disabled:pointer-events-none disabled:opacity-50 lg:hidden"
    >
      <Icon size={24} />
    </button>
  );
}
