"use client";

import { Fragment } from "react";
import { MoreVertical } from "lucide-react";
import { cn } from "cn";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const iconBtn =
  "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground";

/**
 * Per-row actions. Desktop (lg+): the usual row of icon buttons.
 * Phones/tablets: one ⋮ button that opens a menu, so rows keep room for their content.
 *
 * actions: [{ label, icon: LucideIcon, onClick, destructive? }]
 */
export function RowActions({ actions, label = "Actions", className }) {
  return (
    <div className={cn("flex shrink-0", className)}>
      <div className="hidden lg:flex">
        {actions.map(({ label: l, icon: Icon, onClick, destructive }) => (
          <button key={l} type="button" className={cn(iconBtn, destructive && "hover:text-destructive")} aria-label={l} onClick={onClick}>
            <Icon size={15} />
          </button>
        ))}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={label}
          className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground outline-none transition hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted lg:hidden"
        >
          <MoreVertical size={18} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44 lg:hidden">
          {actions.map(({ label: l, icon: Icon, onClick, destructive }, i) => (
            <Fragment key={l}>
              {destructive && i > 0 && <DropdownMenuSeparator />}
              <DropdownMenuItem onClick={onClick} variant={destructive ? "destructive" : "default"} className="min-h-11 gap-3 px-3 text-sm">
                <Icon size={16} />
                {l}
              </DropdownMenuItem>
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
