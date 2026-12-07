"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "cn";

const KEY = "theme";
const listeners = new Set();

const read = () => {
  try {
    return localStorage.getItem(KEY) || "system";
  } catch {
    return "system";
  }
};

export const applyTheme = (theme) => {
  const dark =
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
};

export const setTheme = (theme) => {
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  applyTheme(theme);
  listeners.forEach((l) => l());
};

const subscribe = (listener) => {
  listeners.add(listener);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onMedia = () => read() === "system" && applyTheme("system");
  media.addEventListener("change", onMedia);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onMedia);
  };
};

export const useTheme = () => useSyncExternalStore(subscribe, read, () => "system");

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Icon button that cycles light → dark → system. */
export function ThemeToggle() {
  const theme = useTheme();
  const index = OPTIONS.findIndex((o) => o.value === theme);
  const current = OPTIONS[index === -1 ? 2 : index];
  const next = OPTIONS[(OPTIONS.indexOf(current) + 1) % OPTIONS.length];
  const Icon = current.icon;
  return (
    <button
      type="button"
      onClick={() => setTheme(next.value)}
      title={`Theme: ${current.label} (switch to ${next.label})`}
      aria-label={`Theme: ${current.label}. Switch to ${next.label}`}
      className="inline-flex size-9 items-center justify-center rounded-lg border border-border hover:bg-muted"
    >
      <Icon size={17} />
    </button>
  );
}

/** Compact pill switch (Light / Dark / System) for settings rows. */
export function ThemeSegmented({ className }) {
  const theme = useTheme();
  return (
    <div role="radiogroup" aria-label="Theme" className={cn("inline-flex rounded-full bg-muted p-1", className)}>
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          onClick={() => setTheme(value)}
          className={cn(
            "inline-flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition max-lg:min-h-9",
            theme === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon size={14} />
          {label}
        </button>
      ))}
    </div>
  );
}
