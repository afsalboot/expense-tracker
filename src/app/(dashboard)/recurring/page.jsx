import { RecurringManager } from "@/components/recurring/recurring-manager";
import { PageHeader } from "@/components/shared/page";
import { getAccounts, getCategories, getProfile, getRecurring } from "@/lib/data";

export const metadata = { title: "Recurring" };

export default async function RecurringPage() {
  const [profile, accounts, categories, items] = await Promise.all([
    getProfile(),
    getAccounts(),
    getCategories(),
    getRecurring(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Recurring" description="Bills, subscriptions and salary that repeat automatically." />
      <RecurringManager items={items} accounts={accounts} categories={categories} currency={profile.currency} />
    </div>
  );
}
