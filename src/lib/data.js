// Server-side data access. Every query runs with the user's session, so
// Supabase RLS guarantees users only ever see their own rows.
import { cache } from "react";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/constants";

const uuid = z.uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isUuid = (v) => uuid.safeParse(v).success;
const isDate = (v) => isoDate.safeParse(v).success;

const num = (v) => Number(v) || 0;

// PostgREST: PGRST205 = table/view not found, PGRST202 = function not found.
const isMissingSchema = (error) => error?.code === "PGRST205" || error?.code === "PGRST202";
const SCHEMA_HINT =
  "Database tables are missing. Run supabase/migrations/0001_init.sql in the Supabase SQL Editor.";

const fail = (error, label) => {
  if (error) {
    console.error(`[data] ${label}:`, error.message);
    throw new Error(isMissingSchema(error) ? SCHEMA_HINT : `Could not load ${label}.`);
  }
};

// ── Profile ────────────────────────────────────────────────────

export const getProfile = cache(async () => {
  const { user, supabase } = await requireUser();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, currency")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email,
    full_name: data?.full_name ?? user.user_metadata?.full_name ?? "",
    currency: data?.currency ?? "INR",
  };
});

// ── Accounts ───────────────────────────────────────────────────

export const getAccounts = cache(async ({ includeArchived = false } = {}) => {
  const { supabase } = await requireUser();
  let query = supabase
    .from("account_balances")
    .select("id, name, type, color, archived, opening_balance, balance, created_at")
    .order("created_at");
  if (!includeArchived) query = query.eq("archived", false);
  const { data, error } = await query;
  fail(error, "accounts");
  return data.map((a) => ({ ...a, balance: num(a.balance), opening_balance: num(a.opening_balance) }));
});

// ── Categories ─────────────────────────────────────────────────

export const getCategories = cache(async () => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, type, icon, color")
    .order("name");
  fail(error, "categories");
  return data;
});

export const getCategoryUsage = cache(async () => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("category_totals", {
    p_from: "1900-01-01",
    p_to: "2999-12-31",
    p_type: "expense",
  });
  const { data: income, error: e2 } = await supabase.rpc("category_totals", {
    p_from: "1900-01-01",
    p_to: "2999-12-31",
    p_type: "income",
  });
  const { data: recurring, error: e3 } = await supabase.from("recurring_transactions").select("category_id");
  fail(error || e2 || e3, "category usage");
  const usage = {};
  for (const row of [...data, ...income]) usage[row.category_id] = num(row.tx_count);
  // Recurring items also block deletion, so count them as usage.
  for (const r of recurring) usage[r.category_id] = (usage[r.category_id] ?? 0) + 1;
  return usage;
});

// ── Transactions ───────────────────────────────────────────────

const TX_SELECT = `
  id, type, amount, date, note, account_id, category_id, transfer_account_id, recurring_id, created_at,
  category:categories (id, name, icon, color),
  account:accounts!transactions_account_id_fkey (id, name, color),
  transfer_account:accounts!transactions_transfer_account_id_fkey (id, name, color)
`;

const SORTS = {
  date_desc: ["date", false],
  date_asc: ["date", true],
  amount_desc: ["amount", false],
  amount_asc: ["amount", true],
};

/** Normalises raw search params into safe filter values. */
export const parseTransactionFilters = (sp = {}) => {
  const pick = (k) => (typeof sp[k] === "string" ? sp[k] : undefined);
  const page = Math.max(1, Number.parseInt(pick("page") ?? "1", 10) || 1);
  return {
    q: (pick("q") ?? "").trim().slice(0, 100),
    type: ["income", "expense", "transfer"].includes(pick("type")) ? pick("type") : "",
    category: isUuid(pick("category")) ? pick("category") : "",
    account: isUuid(pick("account")) ? pick("account") : "",
    from: isDate(pick("from")) ? pick("from") : "",
    to: isDate(pick("to")) ? pick("to") : "",
    sort: SORTS[pick("sort")] ? pick("sort") : "date_desc",
    page,
  };
};

const applyFilters = (query, f) => {
  if (f.q) query = query.ilike("note", `%${f.q.replace(/[%_\\]/g, "\\$&")}%`);
  if (f.type) query = query.eq("type", f.type);
  if (f.category) query = query.eq("category_id", f.category);
  if (f.account) query = query.or(`account_id.eq.${f.account},transfer_account_id.eq.${f.account}`);
  if (f.from) query = query.gte("date", f.from);
  if (f.to) query = query.lte("date", f.to);
  const [column, ascending] = SORTS[f.sort] ?? SORTS.date_desc;
  query = query.order(column, { ascending });
  if (column !== "date") query = query.order("date", { ascending: false });
  return query.order("created_at", { ascending: false });
};

export const getTransactions = async (filters, { pageSize = PAGE_SIZE } = {}) => {
  const { supabase } = await requireUser();
  const from = (filters.page - 1) * pageSize;
  const query = applyFilters(
    supabase.from("transactions").select(TX_SELECT, { count: "exact" }),
    filters
  ).range(from, from + pageSize - 1);
  const { data, error, count } = await query;
  fail(error, "transactions");
  return {
    rows: data.map((t) => ({ ...t, amount: num(t.amount) })),
    total: count ?? 0,
    pageCount: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
  };
};

/** All matching transactions (paged internally to get past the 1000 row API limit). */
export const getAllTransactions = async (filters) => {
  const { supabase } = await requireUser();
  const rows = [];
  const chunk = 1000;
  for (let offset = 0; ; offset += chunk) {
    const { data, error } = await applyFilters(
      supabase.from("transactions").select(TX_SELECT),
      filters
    ).range(offset, offset + chunk - 1);
    fail(error, "transactions");
    rows.push(...data);
    if (data.length < chunk) break;
  }
  return rows.map((t) => ({ ...t, amount: num(t.amount) }));
};

export const getRecentTransactions = async (limit = 6) => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("transactions")
    .select(TX_SELECT)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  fail(error, "recent transactions");
  return data.map((t) => ({ ...t, amount: num(t.amount) }));
};

export const getTopExpenses = async (from, to, limit = 10) => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("transactions")
    .select(TX_SELECT)
    .eq("type", "expense")
    .gte("date", from)
    .lte("date", to)
    .order("amount", { ascending: false })
    .limit(limit);
  fail(error, "top expenses");
  return data.map((t) => ({ ...t, amount: num(t.amount) }));
};

// ── Aggregates ─────────────────────────────────────────────────

export const getPeriodTotals = async (from, to, bucket = "month") => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("period_totals", {
    p_from: from,
    p_to: to,
    p_bucket: bucket,
  });
  fail(error, "totals");
  return data.map((r) => ({ bucket: r.bucket, income: num(r.income), expense: num(r.expense) }));
};

export const getCategoryTotals = async (from, to, type = "expense") => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("category_totals", {
    p_from: from,
    p_to: to,
    p_type: type,
  });
  fail(error, "category totals");
  return data.map((r) => ({ ...r, total: num(r.total), tx_count: num(r.tx_count) }));
};

export const sumTotals = (rows) =>
  rows.reduce(
    (acc, r) => ({ income: acc.income + r.income, expense: acc.expense + r.expense }),
    { income: 0, expense: 0 }
  );

// ── Budgets ────────────────────────────────────────────────────

export const getBudgetsWithSpend = async (month) => {
  const { supabase } = await requireUser();
  const [{ data, error }, spend] = await Promise.all([
    supabase
      .from("budgets")
      .select("id, amount, month, category_id, category:categories (id, name, icon, color)")
      .eq("month", month.start),
    getCategoryTotals(month.start, month.end, "expense"),
  ]);
  fail(error, "budgets");
  const spentBy = Object.fromEntries(spend.map((s) => [s.category_id, s.total]));
  return data
    .map((b) => {
      const amount = num(b.amount);
      const spent = spentBy[b.category_id] ?? 0;
      return { ...b, amount, spent, remaining: amount - spent, ratio: amount > 0 ? spent / amount : 0 };
    })
    .sort((a, b) => b.ratio - a.ratio);
};

// ── Recurring ──────────────────────────────────────────────────

export const getRecurring = async () => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("recurring_transactions")
    .select(
      "id, type, amount, note, frequency, start_date, end_date, next_run, active, account_id, category_id, category:categories (id, name, icon, color), account:accounts (id, name)"
    )
    .order("active", { ascending: false })
    .order("next_run");
  fail(error, "recurring transactions");
  return data.map((r) => ({ ...r, amount: num(r.amount) }));
};


// ── Goals ──────────────────────────────────────────────────────

export const getGoals = async () => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("goals")
    .select("id, name, target_amount, saved_amount, deadline, color, created_at")
    .order("created_at");
  fail(error, "goals");
  return data.map((g) => ({ ...g, target_amount: num(g.target_amount), saved_amount: num(g.saved_amount) }));
};
