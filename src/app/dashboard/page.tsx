import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Bookmark,
  CheckCircle2,
  Plus,
  Sparkles,
} from "lucide-react";
import { createClient, requireUser } from "@/lib/supabase/server";
import { getPolls, type PollData } from "@/lib/polls";
import { formatDate } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PollCard } from "@/components/poll-card";

export default async function DashboardOverviewPage() {
  const user = await requireUser();
  const displayName =
    user?.profile?.full_name || user?.profile?.username || "voter";
  const initials =
    (user?.profile?.full_name || "U")
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  const supabase = await createClient();
  const userId = user?.id ?? "";

  const [votesRes, savedRes, notifRes, recommended] = await Promise.all([
    supabase
      .from("votes")
      .select(
        `id, created_at,
         option:poll_options(label), poll:polls(id, question, status, category_id, votes_count)`
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("saved_polls")
      .select("id, poll_id")
      .eq("user_id", userId),
    supabase
      .from("notifications")
      .select("id, read")
      .eq("user_id", userId),
    getPolls({ status: "active", limit: 3 }),
  ]);

  const votes = votesRes.data ?? [];
  const savedCount = savedRes.data?.length ?? 0;
  const unreadCount = (notifRes.data ?? []).filter((n) => !n.read).length;

  const stats = [
    { label: "Polls Voted", value: votes.length, icon: CheckCircle2, color: "bg-primary/10 text-primary", href: "/dashboard/votes" },
    { label: "Saved Polls", value: savedCount, icon: Bookmark, color: "bg-secondary/10 text-secondary", href: "/dashboard/saved" },
    { label: "Notifications", value: unreadCount, icon: Bell, color: "bg-orange-100 text-orange-700", href: "/dashboard/notifications" },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14 border border-border">
            <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-lg font-semibold text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {displayName}!
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Here&apos;s what&apos;s happening with your polls today.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/polls">
              <BarChart3 className="h-4 w-4" />
              Browse Polls
            </Link>
          </Button>
          <Button asChild className="gap-1.5">
            <Link href="/dashboard/settings">
              <Plus className="h-4 w-4" />
              Update Profile
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href}>
              <Card className="transition-all duration-300 hover:-translate-y-0.5 hover:shadow-premium-lg">
                <CardContent className="flex items-center gap-4 p-5">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${stat.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                      {stat.value}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent activity + quick actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-lg">Recent activity</CardTitle>
              <CardDescription>Polls you&apos;ve voted on recently</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="gap-1.5">
              <Link href="/dashboard/votes">
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {votes.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                You haven&apos;t voted on any polls yet.{" "}
                <Link href="/polls" className="font-medium text-primary hover:underline">
                  Browse polls
                </Link>
              </p>
            )}
            {votes.map((v) => {
              const poll = v.poll as unknown as { id: string; question: string } | null;
              const option = v.option as unknown as { label: string } | null;
              if (!poll) return null;
              return (
                <Link
                  key={v.id}
                  href={`/polls/${poll.id}`}
                  className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/60"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-foreground">
                      {poll.question}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        Your choice:
                        <span className="font-semibold text-primary">
                          {option?.label ?? "—"}
                        </span>
                      </span>
                      <span aria-hidden="true">•</span>
                      <span>{formatDate(v.created_at)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              Quick actions
            </CardTitle>
            <CardDescription>Jump back in where you left off</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full justify-start gap-2">
              <Link href="/polls">
                <BarChart3 className="h-4 w-4" />
                Browse all polls
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start gap-2">
              <Link href="/dashboard/saved">
                <Bookmark className="h-4 w-4" />
                View saved polls
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start gap-2">
              <Link href="/dashboard/notifications">
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? `Notifications (${unreadCount} new)` : "Notifications"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recommended polls */}
      {recommended.length > 0 && (
        <div>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Badge className="mb-2 w-fit gap-1.5 bg-primary/10 text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                Active now
              </Badge>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Polls you might like
              </h2>
            </div>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/polls">
                See more
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((poll: PollData) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
