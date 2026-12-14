import Link from "next/link";
import { LayoutGrid, ArrowRight } from "lucide-react";
import type { CategoryData } from "@/lib/polls";
import { formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const CATEGORY_ICONS = ["bg-primary/10 text-primary", "bg-secondary/10 text-secondary", "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400", "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400", "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400", "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-400"];

export function Categories({
  categories,
  counts,
}: {
  categories: CategoryData[];
  counts: Map<string, number>;
}) {
  const visible = categories.slice(0, 8);

  return (
    <section className="bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
          <Badge className="gap-1.5 bg-primary/10 text-primary">
            <LayoutGrid className="h-3.5 w-3.5" />
            Explore Topics
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Browse by category
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground">
            Discover polls across the topics that matter most to citizens
            across the continent.
          </p>
        </div>

        {visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Categories are being set up. Check back soon.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((category, i) => (
              <Link key={category.id} href={`/category/${category.slug}`}>
                <Card className="group h-full p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-premium-lg">
                  <div className="flex items-start gap-4">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${
                        CATEGORY_ICONS[i % CATEGORY_ICONS.length]
                      }`}
                    >
                      <LayoutGrid className="h-6 w-6" />
                    </span>
                    <div className="flex flex-1 flex-col">
                      <h3 className="text-base font-semibold text-foreground">
                        {category.name}
                      </h3>
                      {category.description && (
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {category.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="text-xs font-medium text-muted-foreground">
                      {formatNumber(counts.get(category.id) ?? 0)} polls
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Categories;
