import { useId } from "react";
import { cn } from "cn";

/** SpendWise mark: wallet with a rising trend on an emerald tile (same artwork as public/logo.svg). */
export function Logo({ size = 40, className }) {
  // Unique per instance: a hidden copy (e.g. the desktop sidebar on phones) must not own the
  // gradient the visible copies point at, or they render without a background.
  const gradient = `sw-logo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden className={cn("shrink-0", className)}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34D399" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill="#059669" />
      <rect width="512" height="512" rx="116" fill={`url(#${gradient})`} />
      <rect x="136" y="112" width="232" height="100" rx="28" fill="#fff" fillOpacity=".55" transform="rotate(-9 252 162)" />
      <rect x="92" y="168" width="328" height="236" rx="52" fill="#fff" />
      <path d="M420 244h-88a40 40 0 0 0 0 80h88z" fill="#065F46" />
      <circle cx="334" cy="284" r="14" fill="#fff" />
      <path d="M132 352l48-48 36 30 50-52M228 282h38v38" fill="none" stroke="#059669" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Logo + wordmark. */
export function LogoLockup({ size = 40, className }) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <Logo size={size} />
      <span className="text-lg font-bold tracking-tight">
        Spend<span className="text-emerald-600 dark:text-emerald-400">Wise</span>
      </span>
    </span>
  );
}
