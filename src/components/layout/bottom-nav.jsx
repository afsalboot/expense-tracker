"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "cn";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NAV_ITEMS } from "@/components/layout/nav-links";

// Phones and tablets (below the lg breakpoint, where the desktop sidebar appears):
// three main modules plus "More" for the rest. Settings and Log out live in
// the profile menu in the header, so they are not repeated here.
const MAIN = ["/dashboard", "/transactions", "/budgets"];
const IN_PROFILE_MENU = ["/settings"];
const mainItems = MAIN.map((href) => NAV_ITEMS.find((i) => i.href === href));
const moreItems = NAV_ITEMS.filter((i) => !MAIN.includes(i.href) && !IN_PROFILE_MENU.includes(i.href));

const isActive = (pathname, href) => pathname === href || pathname.startsWith(`${href}/`);

const tab =
  "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors";

export function BottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // On a "More" page the tab takes that page's icon and name (e.g. Goals); otherwise ⋯ More.
  const moreCurrent = moreItems.find((i) => isActive(pathname, i.href));
  const moreActive = !!moreCurrent;
  const MoreIcon = moreCurrent?.icon ?? MoreHorizontal;

  return (
    <>
      <nav
        aria-label="Main"
        data-bottom-nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-xl gap-1 px-2 pt-1">
          {mainItems.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(tab, active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-primary text-primary-foreground")}>
                  <Icon size={18} />
                </span>
                {label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-label={moreCurrent ? `${moreCurrent.label} (more pages)` : "More pages"}
            aria-expanded={open}
            className={cn(tab, moreActive || open ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", moreActive && "bg-primary text-primary-foreground")}>
              <MoreIcon size={moreCurrent ? 18 : 20} />
            </span>
            {moreCurrent?.label ?? "More"}
          </button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" showCloseButton={false} className="gap-4 rounded-t-2xl p-4 pt-3 text-sm lg:hidden">
          <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
          <SheetTitle className="px-1 text-base font-semibold">More</SheetTitle>
          <div className="grid grid-cols-3 gap-2">
            {moreItems.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border p-3 text-xs font-medium transition-colors",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"
                  )}
                >
                  <Icon size={20} />
                  {label}
                </Link>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
