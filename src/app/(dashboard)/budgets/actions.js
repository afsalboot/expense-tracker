"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, refresh } from "@/lib/action-utils";
import { budgetSchema, parse } from "@/lib/validations";

export async function saveBudget(input) {
  const { supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(budgetSchema, input);
  if (error) return { error, fieldErrors };

  const { error: dbErr } = await supabase
    .from("budgets")
    .upsert(data, { onConflict: "user_id,category_id,month" });
  if (dbErr) return dbError(dbErr);
  return refresh();
}

export async function deleteBudget(id) {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Invalid budget." };
  const { error } = await supabase.from("budgets").delete().eq("id", id);
  if (error) return dbError(error);
  return refresh();
}

/** Copies every budget from `fromMonth` into `toMonth`, skipping ones that already exist. */
export async function copyBudgets(fromMonth, toMonth) {
  const { supabase } = await requireUser();
  const month = z.string().regex(/^\d{4}-\d{2}-01$/);
  if (!month.safeParse(fromMonth).success || !month.safeParse(toMonth).success)
    return { error: "Invalid month." };

  const { data, error } = await supabase
    .from("budgets")
    .select("category_id, amount")
    .eq("month", fromMonth);
  if (error) return dbError(error);
  if (!data.length) return { error: "There are no budgets in the previous month to copy." };

  const { error: upErr } = await supabase
    .from("budgets")
    .upsert(
      data.map((b) => ({ ...b, month: toMonth })),
      { onConflict: "user_id,category_id,month", ignoreDuplicates: true }
    );
  if (upErr) return dbError(upErr);
  return { ...refresh(), count: data.length };
}
