import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles email links that use the token_hash flow
// (e.g. "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard").
export const GET = async (request) => {
  const { searchParams, origin } = new URL(request.url);

  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const requestedNext = searchParams.get("next") ?? "/dashboard";
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/dashboard";

  let message = "The link is invalid.";

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });

    if (!error) {
      // Recovery links should always land on the reset form.
      const target = type === "recovery" ? "/reset-password" : next;
      return NextResponse.redirect(`${origin}${target}`);
    }
    console.warn("[auth/confirm] verifyOtp failed:", error.code, error.message);
    message = error.message;
  }

  const url = new URL("/login", origin);
  url.searchParams.set("error", "verification_failed");
  url.searchParams.set("error_description", message);
  return NextResponse.redirect(url);
};
