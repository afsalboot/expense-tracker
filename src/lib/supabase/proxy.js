import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

const AUTH_PAGES = ["/login", "/register", "/forgot-password"];
const PUBLIC_PREFIXES = ["/auth", "/reset-password", ...AUTH_PAGES];

const RECURRING_COOKIE = "sw_recurring";

const isPublic = (pathname) =>
  PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Refreshes the Supabase session cookie on every request and applies
 * route protection: logged-out users can only see public routes, and
 * logged-in users are sent away from the login/register pages.
 */
export const updateSession = async (request) => {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Do not run code between createServerClient and getClaims().
  // getClaims() verifies the JWT locally (refreshing it first if expired), so
  // most requests make no call to the Auth server.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? { id: data.claims.sub } : null;

  const { pathname } = request.nextUrl;

  // Record due recurring transactions once per user per day, here rather than
  // on every page render. Saving or resuming a recurring item also runs it.
  if (user && !isPublic(pathname)) {
    const stamp = `${user.id}:${new Date().toISOString().slice(0, 10)}`; // UTC date, like the DB
    if (request.cookies.get(RECURRING_COOKIE)?.value !== stamp) {
      const { error } = await supabase.rpc("process_recurring");
      if (error) console.error("[proxy] process_recurring:", error.message);
      else response.cookies.set(RECURRING_COOKIE, stamp, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 48 });
    }
  }

  const redirectTo = (path) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    // Keep refreshed auth cookies on the redirect response.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (!user && !isPublic(pathname)) {
    return redirectTo("/login");
  }

  if (user && AUTH_PAGES.includes(pathname)) {
    return redirectTo("/dashboard");
  }

  return response;
};
