import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// getClaims() verifies the session JWT locally against the project's public
// signing keys (cached), so it costs no network round trip, unlike getUser(),
// which asks the Auth server on every call.
const readUser = async (supabase) => {
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: claims.email, user_metadata: claims.user_metadata ?? {} };
};

/** Current user for this request (deduplicated), or null. */
export const getUser = cache(async () => readUser(await createClient()));

/** Current user, or redirect to /login. Returns { user, supabase }. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const user = await readUser(supabase);
  if (!user) redirect("/login");
  return { user, supabase };
});
