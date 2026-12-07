"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Brand, NavLinks } from "@/components/layout/nav-links";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="inline-flex size-9 items-center justify-center rounded-lg border border-border hover:bg-muted lg:hidden"
      >
        <Menu size={18} />
      </SheetTrigger>
      <SheetContent side="left" className="w-72 gap-6 p-5 text-sm">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <Brand />
        <NavLinks onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
