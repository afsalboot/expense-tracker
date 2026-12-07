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

/** Three-way picker used on the settings page. */
export function ThemePicker() {
  const theme = useTheme();
  return (
    <div className="grid grid-cols-3 gap-2">
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          aria-pressed={theme === value}
          className={cn(
            "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition",
            theme === value ? "border-foreground bg-muted" : "border-border hover:bg-muted"
          )}
        >
          <Icon size={18} />
          {label}
        </button>
      ))}
    </div>
  );
}
