import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PollCard } from "@/components/poll-card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Landmark, Newspaper, ShoppingBag, Trophy, Film, Cpu, BarChart3, Leaf } from "lucide-react";
import { getPolls, getCategories } from "@/lib/polls";
import { notFound } from "next/navigation";

const ICONS: Record<string, typeof Landmark> = {
  politics: Landmark,
  "current-affairs": Newspaper,
  "consumer-brands": ShoppingBag,
  sports: Trophy,
  entertainment: Film,
  technology: Cpu,
  economy: BarChart3,
  environment: Leaf,
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === slug);

  if (!category) notFound();

  const polls = await getPolls({ categorySlug: slug });
  const Icon = ICONS[slug] ?? Landmark;

  return (
    <>
      <Navbar />
      <main className="flex-1 pt-20">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <Link
            href="/polls"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all polls
          </Link>

          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="h-7 w-7" strokeWidth={2} />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                {category.name}
              </h1>
              <p className="mt-1 text-muted-foreground">{category.description}</p>
            </div>
          </div>

          <div className="mt-4">
            <Badge variant="secondary">{polls.length} polls</Badge>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {polls.length > 0 ? (
              polls.map((poll) => <PollCard key={poll.id} poll={poll} />)
            ) : (
              <p className="col-span-full text-muted-foreground">
                No polls in this category yet. Check back soon!
              </p>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
