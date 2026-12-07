import { BudgetsManager } from "@/components/budgets/budgets-manager";
import { MonthSwitcher } from "@/components/shared/month-switcher";
import { PageHeader } from "@/components/shared/page";
import { getBudgetsWithSpend, getCategories, getProfile } from "@/lib/data";
import { connection } from "next/server";
import { monthRange, shiftMonth } from "@/lib/format";

export const metadata = { title: "Budgets" };

export default async function BudgetsPage({ searchParams }) {
  const sp = await searchParams;
  await connection(); // the default month depends on today's date
  const month = monthRange(typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : undefined);
  const prevKey = shiftMonth(month.key, -1);

  const [profile, categories, budgets] = await Promise.all([
    getProfile(),
    getCategories(),
    getBudgetsWithSpend(month),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Budgets" description="Set monthly limits and keep your spending on track.">
        <MonthSwitcher
          pathname="/budgets"
          label={month.label}
          prevKey={prevKey}
          nextKey={shiftMonth(month.key, 1)}
          isCurrent={month.key === monthRange().key}
        />
      </PageHeader>
      <BudgetsManager
        budgets={budgets}
        expenseCategories={categories.filter((c) => c.type === "expense")}
        month={month.start}
        previousMonth={monthRange(prevKey).start}
        currency={profile.currency}
      />
    </div>
  );
}
