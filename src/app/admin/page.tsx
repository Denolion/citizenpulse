import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Users,
  FileText,
  ArrowRight,
  Plus,
} from "lucide-react";
import { createClient, requireAdmin } from "@/lib/supabase/server";
import { formatDate, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const [pollsRes, votesRes, usersRes, reportsRes] = await Promise.all([
    supabase.from("polls").select("id, question, status, votes_count, created_at"),
    supabase.from("polls").select("votes_count"),
    supabase.from("profiles").select("id, status, created_at"),
    supabase.from("reports").select("id, status").eq("status", "open"),
  ]);

  const polls = pollsRes.data ?? [];
  const totalVotes = (votesRes.data ?? []).reduce((s, p) => s + (p.votes_count as number), 0);
  const users = usersRes.data ?? [];
  const openReports = reportsRes.data?.length ?? 0;

  const stats = [
    { label: "Total Polls", value: polls.length, icon: BarChart3, href: "/admin/polls" },
    { label: "Total Votes", value: formatNumber(totalVotes), icon: CheckCircle2, href: "/admin/analytics" },
    { label: "Registered Users", value: users.length, icon: Users, href: "/admin/users" },
    { label: "Open Reports", value: openReports, icon: FileText, href: "/admin/reports" },
  ];

  const recentPolls = polls
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Admin overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Platform health at a glance. Signed in as {admin?.profile?.full_name || "admin"}.
          </p>
        </div>
        <Button asChild className="gap-1.5">
          <Link href="/admin/polls/create">
            <Plus className="h-4 w-4" />
            Create poll
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href}>
              <Card className="transition-all duration-300 hover:-translate-y-0.5 hover:shadow-premium-lg">
                <CardContent className="flex items-center gap-4 p-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                    <p className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                      {s.value}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-lg">Recent polls</CardTitle>
            <CardDescription>The latest polls created on the platform</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link href="/admin/polls">
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentPolls.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No polls yet. Create the first one.
            </p>
          )}
          {recentPolls.map((p) => (
            <Link
              key={p.id}
              href={`/polls/${p.id}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/60"
            >
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium text-foreground">
                  {p.question}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDate(p.created_at)} · {formatNumber(p.votes_count)} votes
                </p>
              </div>
              <Badge
                variant={
                  p.status === "active" ? "default" : p.status === "draft" ? "outline" : "secondary"
                }
              >
                {p.status}
              </Badge>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
