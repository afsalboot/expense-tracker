import { ThemePicker } from "@/components/layout/theme-toggle";
import { PageHeader, Panel } from "@/components/shared/page";
import { DangerZone, PasswordForm, ProfileForm } from "@/components/settings/settings-forms";
import { getProfile } from "@/lib/data";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const profile = await getProfile();
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Settings" description="Manage your profile, preferences and security." />
      <Panel title="Profile" description="Your name and the currency used across the app.">
        <ProfileForm profile={profile} />
      </Panel>
      <Panel title="Appearance">
        <ThemePicker />
      </Panel>
      <Panel title="Change password">
        <PasswordForm />
      </Panel>
      <Panel title="Danger zone" className="border-destructive/40">
        <DangerZone />
      </Panel>
    </div>
  );
}
