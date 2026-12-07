import { CategoriesManager } from "@/components/categories/categories-manager";
import { PageHeader } from "@/components/shared/page";
import { getCategories, getCategoryUsage } from "@/lib/data";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [categories, usage] = await Promise.all([getCategories(), getCategoryUsage()]);
  return (
    <div className="space-y-6">
      <PageHeader title="Categories" description="Organise your income and expenses your way." />
      <CategoriesManager categories={categories} usage={usage} />
    </div>
  );
}
