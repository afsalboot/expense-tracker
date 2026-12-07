import { connection } from "next/server";
import Link from "next/link";
import { format, subMonths } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, TriangleAlert, Wallet } from "lucide-react";
import { CategoryDonut, IncomeExpenseChart } from "@/components/charts/charts";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState, Panel, ProgressBar, budgetColor } from "@/components/shared/page";
import { AddTransactionButton } from "@/components/transactions/transaction-form-dialog";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { foldCategories } from "@/lib/chart-utils";
import {
  getAccounts, getBudgetsWithSpend, getCategories, getCategoryTotals, getPeriodTotals, getProfile,
  getRecentTransactions, sumTotals,
} from "@/lib/data";
import { formatCurrency, monthRange, percent, toISODate } from "@/lib/format";

export const metadata = { title: "Dashboard" };

function StatCard({ label, value, hint, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={`rounded-lg p-2 ${tone}`}>
          <Icon size={16} />
        </span>
      </div>
      <p className="mt-3 truncate text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Six month buckets ending with the current month, zero-filled. */
const lastSixMonths = (rows) => {
  const byMonth = Object.fromEntries(rows.map((r) => [r.bucket.slice(0, 7), r]));
  return Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(new Date(), 5 - i);
    const key = format(d, "yyyy-MM");
    return { label: format(d, "MMM"), income: byMonth[key]?.income ?? 0, expense: byMonth[key]?.expense ?? 0 };
  });
};

export default async function DashboardPage() {
  await connection(); // the current month depends on today's date
  const month = monthRange();
  const trendStart = toISODate(subMonths(month.date, 5));

  const [profile, accounts, categories, trendRows, categoryTotals, budgets, recent] = await Promise.all([
    getProfile(),
    getAccounts(),
    getCategories(),
    getPeriodTotals(trendStart, month.end, "month"),
    getCategoryTotals(month.start, month.end, "expense"),
    getBudgetsWithSpend(month),
    getRecentTransactions(6),
  ]);

  const { currency } = profile;
  const balance = accounts.reduce((s, a) => s + a.balance, 0);
  const trend = lastSixMonths(trendRows);
  const thisMonth = sumTotals(trendRows.filter((r) => r.bucket.startsWith(month.key)));
  const net = thisMonth.income - thisMonth.expense;
  const savingsRate = thisMonth.income > 0 ? Math.round((net / thisMonth.income) * 100) : null;
  const alerts = budgets.filter((b) => b.ratio >= 0.8);
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{firstName ? `Hi, ${firstName}` : "Dashboard"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here&apos;s your money for {month.label}.</p>
        </div>
        <AddTransactionButton accounts={accounts} categories={categories} currency={currency} />
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total balance"
          value={formatCurrency(balance, currency)}
          hint={`Across ${accounts.length} account${accounts.length === 1 ? "" : "s"}`}
          icon={Wallet}
          tone="bg-primary/10 text-foreground"
        />
        <StatCard
          label="Income this month"
          value={formatCurrency(thisMonth.income, currency)}
          icon={ArrowDownLeft}
          tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Expenses this month"
          value={formatCurrency(thisMonth.expense, currency)}
          icon={ArrowUpRight}
          tone="bg-red-500/10 text-red-600 dark:text-red-400"
        />
        <StatCard
          label="Net savings"
          value={formatCurrency(net, currency)}
          hint={savingsRate === null ? "No income recorded yet" : `${savingsRate}% of income saved`}
          icon={PiggyBank}
          tone="bg-sky-500/10 text-sky-600 dark:text-sky-400"
        />
      </section>

      {alerts.length > 0 && (
        <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
            <TriangleAlert size={16} /> Budget alerts
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {alerts.map((b) => (
              <li key={b.id}>
                <span className="font-medium">{b.category?.name}</span>:{" "}
                {b.ratio >= 1
                  ? `over budget by ${formatCurrency(b.spent - b.amount, currency)}`
                  : `${percent(b.spent, b.amount)}% used, ${formatCurrency(b.remaining, currency)} left`}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-5">
        <Panel title="Income vs expenses" description="Last 6 months" className="xl:col-span-3">
          <IncomeExpenseChart data={trend} currency={currency} />
        </Panel>

        <Panel
          title="Spending by category"
          description={month.label}
          className="xl:col-span-2"
          action={
            <Link href="/reports" className="text-xs font-medium text-muted-foreground hover:text-foreground">
              Reports →
            </Link>
          }
        >
          {categoryTotals.length ? (
            <CategoryDonut data={foldCategories(categoryTotals)} currency={currency} height={180} />
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">No expenses this month yet.</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Panel
          title="Recent transactions"
          className="xl:col-span-3"
          action={
            <Link href="/transactions" className="text-xs font-medium text-muted-foreground hover:text-foreground">
              View all →
            </Link>
          }
        >
          {recent.length ? (
            <ul className="-my-3 divide-y divide-border">
              {recent.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} currency={currency} />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No transactions yet"
              description="Add your first income or expense to see insights here."
              className="border-0 py-8"
            />
          )}
        </Panel>

        <Panel
          title="Budgets"
          description={month.label}
          className="xl:col-span-2"
          action={
            <Link href="/budgets" className="text-xs font-medium text-muted-foreground hover:text-foreground">
              Manage →
            </Link>
          }
        >
          {budgets.length ? (
            <ul className="space-y-4">
              {budgets.slice(0, 5).map((b) => (
                <li key={b.id} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm">
                    <CategoryIcon icon={b.category?.icon} color={b.category?.color} size="sm" />
                    <span className="flex-1 truncate font-medium">{b.category?.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatCurrency(b.spent, currency)} / {formatCurrency(b.amount, currency)}
                    </span>
                  </div>
                  <ProgressBar value={b.ratio * 100} color={budgetColor(b.ratio)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No budgets for this month.{" "}
              <Link href="/budgets" className="font-medium text-foreground underline underline-offset-4">
                Set one
              </Link>
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}
