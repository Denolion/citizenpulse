import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { createClient, requireAdmin } from "@/lib/supabase/server";
import { formatNumber } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PollActionsMenu } from "./poll-actions";
import { AdminPollRow } from "./poll-row";
import type { AdminPollRowData } from "./types";

export const dynamic = "force-dynamic";

export default async function AdminPollsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("polls")
    .select(
      `id, question, status, visibility, country, votes_count, created_at, expires_at,
       category:categories(name),
       profiles(full_name, username),
       poll_options(id)`
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (params.status && ["draft", "active", "closed"].includes(params.status)) {
    query = query.eq("status", params.status);
  }

  const { data: polls } = await query;
  let rows = (polls ?? []) as unknown as AdminPollRowData[];

  if (params.q) {
    const q = params.q.toLowerCase();
    rows = rows.filter((p) => p.question.toLowerCase().includes(q));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Manage Polls
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length} polls · publish, close, edit, or remove.
          </p>
        </div>
        <Button asChild className="gap-1.5">
          <Link href="/admin/polls/create">
            <Plus className="h-4 w-4" />
            Create poll
          </Link>
        </Button>
      </div>

      <form action="/admin/polls" className="flex gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search polls by question…"
            className="pl-9"
            aria-label="Search polls"
          />
        </div>
        <select
          name="status"
          defaultValue={params.status ?? ""}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="closed">Closed</option>
        </select>
        <Button type="submit" variant="outline">
          Filter
        </Button>
      </form>

      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No polls match your filters.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {rows.map((poll) => (
                <AdminPollRow
                  key={poll.id}
                  poll={poll}
                  actions={<PollActionsMenu pollId={poll.id} status={poll.status} />}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
