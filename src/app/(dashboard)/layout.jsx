import { Suspense } from "react";
import LogoutButton from "@/components/shared/logout-button";
import { Brand, NavLinks } from "@/components/layout/nav-links";
import { NativeBackHandler } from "@/components/layout/native-back-handler";
import { BottomNav } from "@/components/layout/bottom-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Skeleton } from "@/components/shared/page";
import { getProfile } from "@/lib/data";

// Reads the session, so it streams in behind a Suspense boundary.
// getProfile() → requireUser() redirects to /login when signed out.
async function CurrentUser() {
  const profile = await getProfile();
  return <UserMenu name={profile.full_name} email={profile.email} />;
}

export default function DashboardLayout({ children }) {
  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col gap-8 border-r border-border bg-card p-5 lg:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <NavLinks />
        </div>
        <LogoutButton />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header data-app-header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card/85 px-4 backdrop-blur md:px-8">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Suspense fallback={<Skeleton className="size-9 rounded-full" />}>
              <CurrentUser />
            </Suspense>
          </div>
        </header>

        <main data-app-main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">
          {children}
        </main>
      </div>

      {/* Phone / tablet navigation (hidden from lg up, where the sidebar shows) */}
      <BottomNav />
      <NativeBackHandler />
    </div>
  );
}
