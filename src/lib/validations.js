import { z } from "zod";

const id = z.uuid({ message: "Please select a valid option." });
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid date.");
const money = z.coerce
  .number({ message: "Enter a valid amount." })
  .positive("Amount must be greater than 0.")
  .max(999_999_999_999, "Amount is too large.")
  .transform((n) => Math.round(n * 100) / 100);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid color.");
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters.`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"]),
    amount: money,
    date: isoDate,
    account_id: id,
    category_id: id.optional().nullable(),
    transfer_account_id: id.optional().nullable(),
    note: optionalText(200),
  })
  .superRefine((v, ctx) => {
    if (v.type === "transfer") {
      if (!v.transfer_account_id) {
        ctx.addIssue({ code: "custom", path: ["transfer_account_id"], message: "Choose the destination account." });
      } else if (v.transfer_account_id === v.account_id) {
        ctx.addIssue({ code: "custom", path: ["transfer_account_id"], message: "Choose two different accounts." });
      }
    } else if (!v.category_id) {
      ctx.addIssue({ code: "custom", path: ["category_id"], message: "Choose a category." });
    }
  })
  .transform((v) =>
    v.type === "transfer"
      ? { ...v, category_id: null }
      : { ...v, transfer_account_id: null }
  );

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(40),
  type: z.enum(["income", "expense"]),
  icon: z.string().min(1).max(40),
  color,
});

export const accountSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(60),
  type: z.enum(["cash", "bank", "card", "wallet"]),
  opening_balance: z.coerce.number({ message: "Enter a valid amount." }),
  color,
});

export const budgetSchema = z.object({
  category_id: id,
  month: z.string().regex(/^\d{4}-\d{2}-01$/, "Invalid month."),
  amount: money,
});

export const recurringSchema = z
  .object({
    type: z.enum(["income", "expense"]),
    amount: money,
    account_id: id,
    category_id: id,
    frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
    start_date: isoDate,
    end_date: isoDate.optional().nullable().or(z.literal("").transform(() => null)),
    note: optionalText(200),
  })
  .refine((v) => !v.end_date || v.end_date >= v.start_date, {
    path: ["end_date"],
    message: "End date must be after the start date.",
  });

export const goalSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(60),
  target_amount: money,
  saved_amount: z.coerce.number().min(0, "Cannot be negative.").default(0),
  deadline: isoDate.optional().nullable().or(z.literal("").transform(() => null)),
  color,
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Name is required.").max(80),
  currency: z.string().length(3),
});

export const passwordSchema = z
  .object({
    password: z.string().min(8, "Password must contain at least 8 characters."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match." });

/** Returns { data } or { error, fieldErrors } */
export const parse = (schema, input) => {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  const fieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] ?? "form";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { error: result.error.issues[0]?.message ?? "Invalid input.", fieldErrors };
};
