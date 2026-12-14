import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/sections/hero";
import { TrendingPolls } from "@/components/sections/trending-polls";
import { Categories } from "@/components/sections/categories";
import { LiveResults } from "@/components/sections/live-results";
import { CountryBrowser } from "@/components/sections/country-browser";
import { CreatePollCta as CreatePollCTA } from "@/components/sections/create-poll-cta";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getPolls, type PollData } from "@/lib/polls";
import { africanCountries } from "@/lib/countries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [activePolls, allPublic, categories, supabase] = await Promise.all([
    getPolls({ status: "active", limit: 50 }),
    getPolls({ limit: 1000 }),
    getCategories(),
    createClient(),
  ]);

  const { count: totalUsers } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true });

  const totalVotes = allPublic.reduce((s, p) => s + p.votes_count, 0);

  const countryCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  for (const p of allPublic) {
    if (p.country) countryCounts.set(p.country, (countryCounts.get(p.country) ?? 0) + 1);
    if (p.category_id) categoryCounts.set(p.category_id, (categoryCounts.get(p.category_id) ?? 0) + 1);
  }

  const featured: PollData | null =
    [...activePolls].sort((a, b) => b.votes_count - a.votes_count)[0] ?? null;

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Hero
          featured={featured}
          stats={{
            activePolls: activePolls.length,
            users: totalUsers ?? 0,
            countries: africanCountries.length,
            votes: totalVotes,
          }}
        />
        <TrendingPolls />
        <Categories categories={categories} counts={categoryCounts} />
        <LiveResults polls={activePolls} />
        <CountryBrowser counts={countryCounts} />
        <CreatePollCTA />
      </main>
      <Footer />
    </>
  );
}
