"use server";

import { requireUser } from "@/lib/auth";
import { dbError, refresh } from "@/lib/action-utils";
import { CURRENCIES } from "@/lib/format";
import { parse, passwordSchema, profileSchema } from "@/lib/validations";

export async function updateProfile(input) {
  const { user, supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(profileSchema, input);
  if (error) return { error, fieldErrors };
  if (!CURRENCIES.some((c) => c.code === data.currency)) return { error: "Unsupported currency." };

  const { error: dbErr } = await supabase
    .from("profiles")
    .upsert({ id: user.id, full_name: data.full_name, currency: data.currency });
  if (dbErr) return dbError(dbErr);

  // Keep the auth metadata in sync (used in emails and as a fallback).
  await supabase.auth.updateUser({ data: { full_name: data.full_name } });
  return refresh();
}

export async function changePassword(input) {
  const { supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(passwordSchema, input);
  if (error) return { error, fieldErrors };

  const { error: authErr } = await supabase.auth.updateUser({ password: data.password });
  if (authErr) return { error: authErr.message };
  return { ok: true };
}

/** Deletes all transactions, budgets, recurring items and goals. Accounts and categories stay. */
export async function resetData(confirmation) {
  const { user, supabase } = await requireUser();
  if (confirmation !== "DELETE") return { error: 'Type "DELETE" to confirm.' };

  for (const table of ["transactions", "recurring_transactions", "budgets", "goals"]) {
    const { error } = await supabase.from(table).delete().eq("user_id", user.id);
    if (error) return dbError(error);
  }
  return refresh();
}
