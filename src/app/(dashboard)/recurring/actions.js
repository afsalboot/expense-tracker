"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { dbError, refresh } from "@/lib/action-utils";
import { parse, recurringSchema } from "@/lib/validations";

export async function saveRecurring(id, input) {
  const { supabase } = await requireUser();
  const { data, error, fieldErrors } = parse(recurringSchema, input);
  if (error) return { error, fieldErrors };

  let payload = data;
  if (!id) {
    payload = { ...data, next_run: data.start_date, active: true };
  } else {
    // Changing the schedule restarts it from the (new) start date, but never
    // re-creates occurrences that were already generated.
    const { data: existing, error: getErr } = await supabase
      .from("recurring_transactions")
      .select("start_date, frequency, next_run")
      .eq("id", id)
      .single();
    if (getErr) return dbError(getErr);
    const scheduleChanged =
      existing.start_date !== data.start_date || existing.frequency !== data.frequency;
    if (scheduleChanged) {
      payload = {
        ...data,
        next_run: data.start_date > existing.next_run ? data.start_date : existing.next_run,
      };
    }
  }

  const { error: dbErr } = id
    ? await supabase.from("recurring_transactions").update(payload).eq("id", id)
    : await supabase.from("recurring_transactions").insert(payload);
  if (dbErr) return dbError(dbErr, { "23503": "The selected account or category no longer exists." });

  // Generate anything that is already due (e.g. a start date in the past).
  await supabase.rpc("process_recurring");
  return refresh();
}

export async function setRecurringActive(id, active) {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Invalid item." };

  const update = { active: Boolean(active) };
  if (active) {
    // Resuming skips the paused period instead of back-filling it.
    const { data: item } = await supabase
      .from("recurring_transactions")
      .select("next_run")
      .eq("id", id)
      .single();
    const today = new Date().toISOString().slice(0, 10);
    if (item && item.next_run < today) update.next_run = today;
  }

  const { error } = await supabase.from("recurring_transactions").update(update).eq("id", id);
  if (error) return dbError(error);
  if (active) await supabase.rpc("process_recurring");
  return refresh();
}

export async function deleteRecurring(id) {
  const { supabase } = await requireUser();
  if (!z.uuid().safeParse(id).success) return { error: "Invalid item." };
  // Already-generated transactions are kept (recurring_id is set to null).
  const { error } = await supabase.from("recurring_transactions").delete().eq("id", id);
  if (error) return dbError(error);
  return refresh();
}
