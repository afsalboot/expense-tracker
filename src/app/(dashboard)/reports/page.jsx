import { connection } from "next/server";
import {
  differenceInCalendarDays, eachDayOfInterval, eachMonthOfInterval, endOfMonth, format, parseISO, startOfMonth,
  startOfYear, subMonths,
} from "date-fns";
import { ChartPie, Download } from "lucide-react";
import { CategoryDonut, IncomeExpenseChart, SpendingTrendChart } from "@/components/charts/charts";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState, PageHeader, Panel } from "@/components/shared/page";
import { RangePicker } from "@/components/reports/range-picker";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { foldCategories } from "@/lib/chart-utils";
import { getCategoryTotals, getPeriodTotals, getProfile, getTopExpenses, sumTotals } from "@/lib/data";
import { formatCurrency, toISODate } from "@/lib/format";

export const metadata = { title: "Reports" };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

const resolveRange = (sp) => {
  const now = new Date();
  const range = typeof sp.range === "string" ? sp.range : "this_month";
  switch (range) {
    case "last_month": {
      const d = subMonths(now, 1);
      return { range, from: startOfMonth(d), to: endOfMonth(d) };
    }
    case "last_3":
      return { range, from: startOfMonth(subMonths(now, 2)), to: endOfMonth(now) };
    case "last_6":
      return { range, from: startOfMonth(subMonths(now, 5)), to: endOfMonth(now) };
    case "last_12":
      return { range, from: startOfMonth(subMonths(now, 11)), to: endOfMonth(now) };
    case "this_year":
      return { range, from: startOfYear(now), to: endOfMonth(now) };
    case "custom":
      if (ISO.test(sp.from ?? "") && ISO.test(sp.to ?? "") && sp.from <= sp.to)
        return { range, from: parseISO(sp.from), to: parseISO(sp.to) };
      return { range, from: startOfMonth(now), to: endOfMonth(now) };
    default:
      return { range: "this_month", from: startOfMonth(now), to: endOfMonth(now) };
  }
};

export default async function ReportsPage({ searchParams }) {
  const sp = await searchParams;
  await connection(); // the default range depends on today's date
  const { range, from, to } = resolveRange(sp);
  const fromISO = toISODate(from);
  const toISO = toISODate(to);
  const days = differenceInCalendarDays(to, from) + 1;
  const byMonth = days > 62;

  const [profile, buckets, daily, expenseCats, incomeCats, topExpenses] = await Promise.all([
    getProfile(),
    getPeriodTotals(fromISO, toISO, byMonth ? "month" : "week"),
    getPeriodTotals(fromISO, toISO, "day"),
    getCategoryTotals(fromISO, toISO, "expense"),
    getCategoryTotals(fromISO, toISO, "income"),
    getTopExpenses(fromISO, toISO, 8),
  ]);
  const { currency } = profile;

  const totals = sumTotals(daily);
  const net = totals.income - totals.expense;
  const avgDaily = totals.expense / days;

  // Zero-filled series so gaps show as zero instead of disappearing.
  const dailyMap = Object.fromEntries(daily.map((d) => [d.bucket, d.expense]));
  const dailySeries = eachDayOfInterval({ start: from, end: to }).map((d) => ({
    label: format(d, days > 92 ? "dd MMM yy" : "dd MMM"),
    value: dailyMap[toISODate(d)] ?? 0,
  }));

  let periodSeries;
  if (byMonth) {
    const m = Object.fromEntries(buckets.map((b) => [b.bucket.slice(0, 7), b]));
    periodSeries = eachMonthOfInterval({ start: from, end: to }).map((d) => {
      const k = format(d, "yyyy-MM");
      return { label: format(d, "MMM yy"), income: m[k]?.income ?? 0, expense: m[k]?.expense ?? 0 };
    });
  } else {
    periodSeries = buckets.map((b) => ({ label: `Wk of ${format(parseISO(b.bucket), "dd MMM")}`, ...b }));
  }

  const hasData = totals.income > 0 || totals.expense > 0;
  const exportHref = `/transactions/export?from=${fromISO}&to=${toISO}`;

  const cards = [
    { label: "Income", value: totals.income, tone: "text-emerald-600 dark:text-emerald-400" },
    { label: "Expenses", value: totals.expense, tone: "text-red-600 dark:text-red-400" },
    { label: "Net", value: net, tone: net < 0 ? "text-red-600 dark:text-red-400" : "" },
    { label: "Avg. daily spend", value: avgDaily, tone: "" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description={`${format(from, "dd MMM yyyy")} – ${format(to, "dd MMM yyyy")}`}>
        <RangePicker range={range} from={fromISO} to={toISO} />
        <a href={exportHref} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted max-lg:min-h-11">
          <Download size={16} /> Export
        </a>
      </PageHeader>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className={`mt-2 truncate text-2xl font-bold tabular-nums ${c.tone}`}>{formatCurrency(c.value, currency)}</p>
          </div>
        ))}
      </section>

      {!hasData ? (
        <EmptyState icon={ChartPie} title="No data for this period" description="Pick a different date range or add some transactions." />
      ) : (
        <>
          <Panel title="Income vs expenses" description={byMonth ? "By month" : "By week"}>
            <IncomeExpenseChart data={periodSeries} currency={currency} />
          </Panel>

          <Panel title="Daily spending" description={`Average ${formatCurrency(avgDaily, currency)} per day`}>
            <SpendingTrendChart data={dailySeries} currency={currency} />
          </Panel>

          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="Expenses by category">
              {expenseCats.length ? (
                <CategoryDonut data={foldCategories(expenseCats)} currency={currency} />
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No expenses in this period.</p>
              )}
            </Panel>
            <Panel title="Income by category">
              {incomeCats.length ? (
                <CategoryDonut data={foldCategories(incomeCats)} currency={currency} />
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No income in this period.</p>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="Category breakdown" description="All expense categories">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="py-2 font-medium">Category</th>
                      <th className="py-2 text-right font-medium">Txns</th>
                      <th className="py-2 text-right font-medium">Share</th>
                      <th className="py-2 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {expenseCats.map((c) => (
                      <tr key={c.category_id}>
                        <td className="py-2.5">
                          <span className="flex items-center gap-2">
                            <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                            {c.name}
                          </span>
                        </td>
                        <td className="py-2.5 text-right text-muted-foreground tabular-nums">{c.tx_count}</td>
                        <td className="py-2.5 text-right text-muted-foreground tabular-nums">
                          {totals.expense > 0 ? Math.round((c.total / totals.expense) * 100) : 0}%
                        </td>
                        <td className="py-2.5 text-right font-medium tabular-nums">{formatCurrency(c.total, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel title="Largest expenses">
              {topExpenses.length ? (
                <ul className="-my-3 divide-y divide-border">
                  {topExpenses.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} currency={currency} />
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No expenses in this period.</p>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
