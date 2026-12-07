import { AccountsManager } from "@/components/accounts/accounts-manager";
import { PageHeader } from "@/components/shared/page";
import { getAccounts, getProfile } from "@/lib/data";
import { formatCurrency } from "@/lib/format";

export const metadata = { title: "Accounts" };

export default async function AccountsPage() {
  const [profile, accounts] = await Promise.all([getProfile(), getAccounts({ includeArchived: true })]);
  const net = accounts.filter((a) => !a.archived).reduce((s, a) => s + a.balance, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        description={`Your cash, bank accounts, cards and wallets. Net worth: ${formatCurrency(net, profile.currency)}`}
      />
      <AccountsManager accounts={accounts} currency={profile.currency} />
    </div>
  );
}
