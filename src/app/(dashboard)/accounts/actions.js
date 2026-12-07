"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, refresh } from "@/lib/action-utils";
import { accountSchema, parse } from "@/lib/validations";

export async function saveAccount(id, input) {
  const { supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(accountSchema, input);
  if (error) return { error, fieldErrors };

  const { error: dbErr } = id
    ? await supabase.from("accounts").update(data).eq("id", id)
    : await supabase.from("accounts").insert(data);
  if (dbErr) return dbError(dbErr);
  return refresh();
}

export async function setAccountArchived(id, archived) {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Invalid account." };
  const { error } = await supabase.from("accounts").update({ archived: Boolean(archived) }).eq("id", id);
  if (error) return dbError(error);
  return refresh();
}

export async function deleteAccount(id) {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Invalid account." };
  const { error } = await supabase.from("accounts").delete().eq("id", id);
  if (error)
    return dbError(error, {
      "23503": "This account has transactions. Archive it instead, or delete its transactions first.",
    });
  return refresh();
}
