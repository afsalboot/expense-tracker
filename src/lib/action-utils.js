import { revalidatePath } from "next/cache";

const FRIENDLY = {
  "23503": "This item is still used by other records.",
  "23505": "An item with this name already exists.",
  "23514": "Some values are not allowed.",
};

/** Turns a Supabase/PostgREST error into an action result. */
export const dbError = (error, messages = {}) => {
  console.error("[action]", error.code, error.message);
  return { error: messages[error.code] ?? FRIENDLY[error.code] ?? "Something went wrong. Please try again." };
};

/** Every page summarises data from several modules, so refresh the whole app. */
export const refresh = () => {
  revalidatePath("/", "layout");
  return { ok: true };
};
