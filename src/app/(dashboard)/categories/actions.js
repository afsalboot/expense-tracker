"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, refresh } from "@/lib/action-utils";
import { categorySchema, parse } from "@/lib/validations";

export async function saveCategory(id, input) {
  const { supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(categorySchema, input);
  if (error) return { error, fieldErrors };

  // A category's type can't change once transactions use it.
  const payload = id ? { name: data.name, icon: data.icon, color: data.color } : data;

  const { error: dbErr } = id
    ? await supabase.from("categories").update(payload).eq("id", id)
    : await supabase.from("categories").insert(payload);
  if (dbErr) return dbError(dbErr, { "23505": `A ${data.type} category named "${data.name}" already exists.` });
  return refresh();
}

/**
 * Deletes a category. If transactions or recurring items use it and a
 * `reassignTo` category is given, they are moved there first.
 */
export async function deleteCategory(id, reassignTo = null) {
  const { supabase } = await requireUser();
  const ids = z.object({ id: z.uuid(), reassignTo: z.uuid().nullable() }).safeParse({ id, reassignTo });
  if (!ids.success) return { error: "Invalid category." };

  if (reassignTo) {
    if (reassignTo === id) return { error: "Choose a different category." };
    const { data: pair, error: pairErr } = await supabase
      .from("categories")
      .select("id, type")
      .in("id", [id, reassignTo]);
    if (pairErr) return dbError(pairErr);
    if (pair.length !== 2 || pair[0].type !== pair[1].type)
      return { error: "Transactions can only move to a category of the same type." };

    for (const table of ["transactions", "recurring_transactions"]) {
      const { error } = await supabase.from(table).update({ category_id: reassignTo }).eq("category_id", id);
      if (error) return dbError(error);
    }
  }

  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error)
    return dbError(error, { "23503": "This category is in use. Choose a category to move its transactions to." });
  return refresh();
}
