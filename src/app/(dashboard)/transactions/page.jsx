import { ArrowLeftRight, Download } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { Pagination } from "@/components/shared/pagination";
import { AddTransactionButton } from "@/components/transactions/transaction-form-dialog";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionList } from "@/components/transactions/transaction-list";
import {
  getAccounts, getCategories, getProfile, getTransactions, parseTransactionFilters, } from "@/lib/data";
import { formatCurrency } from "@/lib/format";

export const metadata = { title: "Transactions" };

const toQuery = (filters) => {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (k === "page") continue;
    if (k === "sort" && v === "date_desc") continue;
    if (v) params.set(k, v);
  }
  return params.toString();
};

export default async function TransactionsPage({ searchParams }) {
  const filters = parseTransactionFilters(await searchParams);

  const [profile, accounts, categories, result] = await Promise.all([
    getProfile(),
    getAccounts({ includeArchived: true }),
    getCategories(),
    getTransactions(filters),
  ]);
  const { currency } = profile;
  const query = toQuery(filters);

  const pageIncome = result.rows.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const pageExpense = result.rows.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6">
      {/* Phones: actions move into the toolbar (export icon) and the floating + button. */}
      <PageHeader title="Transactions" description="Every income, expense and transfer in one place." actionsClassName="max-lg:contents">
        <a
          href={`/transactions/export${query ? `?${query}` : ""}`}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted max-lg:hidden"
        >
          <Download size={16} /> Export CSV
        </a>
        <AddTransactionButton accounts={accounts} categories={categories} currency={currency} />
      </PageHeader>

      <TransactionFilters accounts={accounts} categories={categories} />

      {result.rows.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title={query ? "No matching transactions" : "No transactions yet"}
          description={
            query ? "Try changing or clearing your filters." : "Add your first income or expense to start tracking."
          }
        >
          {!query && <AddTransactionButton accounts={accounts} categories={categories} currency={currency} floating={false} />}
        </EmptyState>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            On this page: income {formatCurrency(pageIncome, currency)} · expenses {formatCurrency(pageExpense, currency)}
          </p>
          <TransactionList rows={result.rows} accounts={accounts} categories={categories} currency={currency} />
          <Pagination
            page={filters.page}
            pageCount={result.pageCount}
            total={result.total}
            pathname="/transactions"
            searchParams={query}
          />
        </>
      )}
    </div>
  );
}
