"use server";

import { requireUser } from "@/lib/auth";
import { dbError, refresh } from "@/lib/action-utils";
import { parse, transactionSchema } from "@/lib/validations";
import { z } from "zod";

export async function saveTransaction(id, input) {
  const { supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(transactionSchema, input);
  if (error) return { error, fieldErrors };

  const query = id
    ? supabase.from("transactions").update(data).eq("id", id)
    : supabase.from("transactions").insert(data);

  const { error: dbErr } = await query;
  if (dbErr) return dbError(dbErr, { "23503": "The selected account or category no longer exists." });
  return refresh();
}

export async function deleteTransaction(id) {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Invalid transaction." };
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) return dbError(error);
  return refresh();
}

export async function deleteTransactions(ids) {
  const { supabase } = await requireUser();
  if (!z.array(z.uuid()).min(1).max(500).safeParse(ids).success) return { error: "Nothing selected." };
  const { error } = await supabase.from("transactions").delete().in("id", ids);
  if (error) return dbError(error);
  return refresh();
}
