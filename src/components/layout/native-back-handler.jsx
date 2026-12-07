"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

const HOME = "/dashboard";
const EXIT_WINDOW_MS = 2000;
const OPEN_OVERLAY =
  '[role="dialog"][data-open], [role="alertdialog"][data-open], [role="listbox"][data-open], [role="menu"][data-open]';

/**
 * Android back button / back gesture inside the Capacitor app (does nothing in a normal browser):
 *  1. A dialog, sheet, dropdown or menu is open → close it.
 *  2. Any page other than the dashboard → go to the dashboard.
 *  3. On the dashboard → first back shows a hint, a second back within 2 s leaves the app.
 */
export function NativeBackHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const lastBack = useRef(0);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let handle;
    let cancelled = false;

    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const { App } = await import("@capacitor/app");

      const listener = await App.addListener("backButton", () => {
        const overlay = document.querySelector(OPEN_OVERLAY);
        if (overlay) {
          // Base UI closes popups on Escape.
          overlay.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
          return;
        }

        if (pathRef.current !== HOME) {
          router.replace(HOME, { scroll: true });
          return;
        }

        const now = Date.now();
        if (now - lastBack.current < EXIT_WINDOW_MS) {
          toast.dismiss("exit-hint");
          App.minimizeApp(); // back to the phone's home screen, like other Android apps
          lastBack.current = 0;
        } else {
          lastBack.current = now;
          toast("Swipe back again to exit", { id: "exit-hint", duration: EXIT_WINDOW_MS });
        }
      });

      if (cancelled) listener.remove();
      else handle = listener;
    })();

    return () => {
      cancelled = true;
      handle?.remove();
    };
  }, [router]);

  return null;
}
