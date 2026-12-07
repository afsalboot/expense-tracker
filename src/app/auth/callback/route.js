import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// PKCE flow: Supabase redirects here with ?code=… (or ?error=… when the link
// is invalid/expired). The code can only be exchanged in the same browser that
// requested the email, because it needs the code-verifier cookie set then.
export const GET = async (request) => {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next") ?? "/dashboard";

  // Prevent open redirects
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";

  const fail = (message) => {
    const url = new URL("/login", origin);
    url.searchParams.set("error", "authentication_failed");
    if (message) url.searchParams.set("error_description", message);
    return NextResponse.redirect(url);
  };

  // Supabase reports expired / already-used links as query params, without a code.
  const supabaseError = searchParams.get("error_description") || searchParams.get("error");
  if (supabaseError) {
    console.warn("[auth/callback] Supabase error:", searchParams.get("error_code"), supabaseError);
    return fail(supabaseError);
  }

  if (!code) return fail("The link is missing its verification code.");

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.warn("[auth/callback] exchangeCodeForSession failed:", error.code, error.message);
    return fail(
      error.code === "bad_code_verifier" || /code verifier/i.test(error.message)
        ? "Open the link in the same browser where you requested it, or request a new one."
        : error.message
    );
  }

  return NextResponse.redirect(`${origin}${next}`);
};
