import { requireAdmin } from "@/lib/supabase/server";
import { getCategories } from "@/lib/polls";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryRow } from "./category-row";
import { AddCategory } from "./add-category";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const categories = await getCategories();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Categories
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {categories.length} categories used to organize polls.
        </p>
      </div>

      <AddCategory />

      <Card>
        <CardContent className="p-0">
          {categories.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No categories yet. Add the first one above.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {categories.map((c) => (
                <CategoryRow key={c.id} category={c} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
