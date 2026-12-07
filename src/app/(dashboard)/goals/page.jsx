import { GoalsManager } from "@/components/goals/goals-manager";
import { PageHeader } from "@/components/shared/page";
import { getGoals, getProfile } from "@/lib/data";

export const metadata = { title: "Goals" };

export default async function GoalsPage() {
  const [profile, goals] = await Promise.all([getProfile(), getGoals()]);
  return (
    <div className="space-y-6">
      <PageHeader title="Savings goals" description="Put money aside for the things that matter." />
      <GoalsManager goals={goals} currency={profile.currency} />
    </div>
  );
}
