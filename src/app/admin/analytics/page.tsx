import { Activity, TrendingUp, Trophy, Calendar } from "lucide-react";
import { createClient, requireAdmin } from "@/lib/supabase/server";
import { cn, formatNumber } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import {
  CategoryDistributionChart,
  MonthlyGrowthChart,
  SignupsChart,
  VotesOverTimeChart,
  type CategorySlice,
  type DailyVotes,
  type MonthlyRow,
} from "./charts";

export const dynamic = "force-dynamic";

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

function labelDay(day: string) {
  const d = new Date(day + "T00:00:00Z");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

function labelMonth(month: string) {
  const d = new Date(month + "-01T00:00:00Z");
  return d.toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });
}

export default async function AdminAnalyticsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [votesRes, pollsRes, profilesRes] = await Promise.all([
    supabase.from("votes").select("created_at").order("created_at", { ascending: false }).limit(5000),
    supabase.from("polls").select("created_at, votes_count, category_id, categories(name)").limit(2000),
    supabase.from("profiles").select("created_at").order("created_at", { ascending: false }).limit(5000),
  ]);

  const votes = votesRes.data ?? [];
  const polls = pollsRes.data ?? [];
  const profiles = profilesRes.data ?? [];

  // Daily series for the last 30 days (filled with zeros so gaps are visible)
  const votesByDay = new Map<string, number>();
  for (const v of votes) votesByDay.set(dayKey(v.created_at), (votesByDay.get(dayKey(v.created_at)) ?? 0) + 1);

  const signupsByDay = new Map<string, number>();
  for (const p of profiles) signupsByDay.set(dayKey(p.created_at), (signupsByDay.get(dayKey(p.created_at)) ?? 0) + 1);

  const dailySeries: DailyVotes[] = [];
  const signupSeries: DailyVotes[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailySeries.push({ date: labelDay(key), votes: votesByDay.get(key) ?? 0 });
    signupSeries.push({ date: labelDay(key), votes: signupsByDay.get(key) ?? 0 });
  }

  // Monthly rollup, last 6 months
  const pollsByMonth = new Map<string, number>();
  const votesByMonth = new Map<string, number>();
  for (const p of polls) {
    const key = dayKey(p.created_at).slice(0, 7);
    pollsByMonth.set(key, (pollsByMonth.get(key) ?? 0) + 1);
    votesByMonth.set(key, (votesByMonth.get(key) ?? 0) + (p.votes_count ?? 0));
  }
  const monthly: MonthlyRow[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(today.getUTCFullYear(), today.getUTCMonth() - i, 1);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    monthly.push({
      month: labelMonth(key),
      polls: pollsByMonth.get(key) ?? 0,
      votes: votesByMonth.get(key) ?? 0,
    });
  }

  // Category distribution
  const catCounts = new Map<string, number>();
  for (const p of polls) {
    const cat = p.categories as unknown as { name: string } | null;
    const name = cat?.name ?? "Uncategorised";
    catCounts.set(name, (catCounts.get(name) ?? 0) + 1);
  }
  const categorySlices: CategorySlice[] = [...catCounts.entries()]
    .map(([name, polls]) => ({ name, polls }))
    .sort((a, b) => b.polls - a.polls)
    .slice(0, 8);

  // Key metrics
  const totalVotes = polls.reduce((s, p) => s + (p.votes_count ?? 0), 0);
  const totalPolls = polls.length;
  const totalUsers = profiles.length;
  const votedPolls = polls.filter((p) => (p.votes_count ?? 0) > 0).length;
  const avgTurnout = totalPolls > 0 ? Math.round((votedPolls / totalPolls) * 100) : 0;
  const topCategory = categorySlices[0]?.name ?? "—";

  // Peak weekday by votes
  const weekdayVotes = new Map<string, number>();
  for (const v of votes) {
    const day = new Date(v.created_at).toLocaleDateString("en-GB", { weekday: "long" });
    weekdayVotes.set(day, (weekdayVotes.get(day) ?? 0) + 1);
  }
  const peakDay =
    [...weekdayVotes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";

  const keyMetrics = [
    { label: "Total Votes", value: formatNumber(totalVotes), icon: Activity, color: "bg-primary/10 text-primary" },
    { label: "Avg Turnout", value: `${avgTurnout}%`, icon: TrendingUp, color: "bg-secondary/10 text-secondary" },
    { label: "Top Category", value: topCategory, icon: Trophy, color: "bg-amber-100 text-amber-700" },
    { label: "Peak Day", value: peakDay, icon: Calendar, color: "bg-rose-100 text-rose-700" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatNumber(totalVotes)} votes · {formatNumber(totalPolls)} polls · {formatNumber(totalUsers)} users — live platform data.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {keyMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card
              key={metric.label}
              className="transition-all duration-300 hover:-translate-y-0.5 hover:shadow-premium-lg"
            >
              <CardContent className="flex items-center gap-4 p-5">
                <span
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                    metric.color
                  )}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <p className="mt-0.5 truncate text-2xl font-bold tracking-tight text-foreground">
                    {metric.value}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <VotesOverTimeChart data={dailySeries} />

      <div className="grid gap-6 lg:grid-cols-2">
        <CategoryDistributionChart data={categorySlices} />
        <MonthlyGrowthChart data={monthly} />
      </div>

      <SignupsChart data={signupSeries} />
    </div>
  );
}
