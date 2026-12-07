import { PageHeader } from "@/components/shared/page";
import { SettingsView } from "@/components/settings/settings-forms";
import { getProfile } from "@/lib/data";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const profile = await getProfile();
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Settings" description="Manage your profile, preferences and security." />
      <SettingsView profile={profile} />
    </div>
  );
}
