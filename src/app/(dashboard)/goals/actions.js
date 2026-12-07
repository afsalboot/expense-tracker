"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, refresh } from "@/lib/action-utils";
import { goalSchema, parse } from "@/lib/validations";

export async function saveGoal(id, input) {
  const { supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(goalSchema, input);
  if (error) return { error, fieldErrors };

  const { error: dbErr } = id
    ? await supabase.from("goals").update(data).eq("id", id)
    : await supabase.from("goals").insert(data);
  if (dbErr) return dbError(dbErr);
  return refresh();
}

/** Adds (positive) or withdraws (negative) money from a goal. */
export async function contributeToGoal(id, amount) {
  const { supabase } = await requireUser();
  const parsed = z
    .object({ id: z.uuid(), amount: z.coerce.number().refine((n) => n !== 0, "Enter an amount.") })
    .safeParse({ id, amount });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data: goal, error: getErr } = await supabase
    .from("goals")
    .select("saved_amount")
    .eq("id", id)
    .single();
  if (getErr) return dbError(getErr);

  const next = Math.round((Number(goal.saved_amount) + parsed.data.amount) * 100) / 100;
  if (next < 0) return { error: "You can't withdraw more than you've saved." };

  const { error } = await supabase.from("goals").update({ saved_amount: next }).eq("id", id);
  if (error) return dbError(error);
  return refresh();
}

export async function deleteGoal(id) {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Invalid goal." };
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) return dbError(error);
  return refresh();
}
