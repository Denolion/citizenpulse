import type { Metadata } from "next";
import { Search, BarChart3 } from "lucide-react";
import Link from "next/link";
import { getPolls, getCategories } from "@/lib/polls";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PollCard } from "@/components/poll-card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PollsBrowser } from "./browser";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "All Polls — CitizenPulse",
  description:
    "Browse every active and closed poll on CitizenPulse. Filter by trending, active, or closed polls and have your say.",
};

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
] as const;

export default async function PollsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; country?: string }>;
}) {
  const params = await searchParams;
  const [polls, categories] = await Promise.all([
    getPolls({ search: params.q, categorySlug: params.category, country: params.country }),
    getCategories(),
  ]);

  const counts = {
    all: polls.length,
    active: polls.filter((p) => p.status === "active").length,
    closed: polls.filter((p) => p.status === "closed").length,
  };

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 pt-28 pb-8 sm:px-6 lg:px-8 lg:pt-32">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <Badge className="w-fit gap-1.5 bg-primary/10 text-primary">
                <BarChart3 className="h-3.5 w-3.5" />
                Browse Polls
              </Badge>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                All Polls
              </h1>
              <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
                Explore every poll running on CitizenPulse. Filter by what&apos;s
                still open and what&apos;s already closed — then cast your vote.
              </p>
            </div>

            {/* Search + category filters */}
            <form className="flex flex-col gap-3 sm:flex-row sm:items-center" action="/polls">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  name="q"
                  defaultValue={params.q ?? ""}
                  placeholder="Search polls, topics, countries…"
                  aria-label="Search polls"
                  className="h-11 pl-9"
                />
              </div>
              {params.category && <input type="hidden" name="category" value={params.category} />}
              {params.country && <input type="hidden" name="country" value={params.country} />}
              <Button type="submit" variant="outline" size="lg" className="h-11">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/polls"
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  !params.category
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted"
                )}
              >
                All categories
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/polls?category=${c.slug}`}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    params.category === c.slug
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  )}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <PollsBrowser polls={polls} counts={counts} filters={FILTERS} />
        </section>
      </main>
      <Footer />
    </>
  );
}
