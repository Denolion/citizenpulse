import Link from "next/link";
import { CheckCircle2, BarChart3 } from "lucide-react";
import { createClient, requireUser } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function VotesPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: votes } = await supabase
    .from("votes")
    .select(
      `id, created_at,
       option:poll_options(label, color),
       poll:polls(id, question, status, country)`
    )
    .eq("user_id", user?.id ?? "")
    .order("created_at", { ascending: false });

  const rows = votes ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">My Votes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every vote you&apos;ve cast on CitizenPulse.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Vote history</CardTitle>
          <CardDescription>{rows.length} votes recorded</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <BarChart3 className="h-10 w-10 text-muted-foreground/50" />
              <p className="mt-4 text-sm font-medium text-foreground">No votes yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Votes you cast will appear here.
              </p>
              <Button asChild className="mt-6 gap-2">
                <Link href="/polls">Browse polls</Link>
              </Button>
            </div>
          )}
          {rows.map((v) => {
            const poll = v.poll as unknown as { id: string; question: string; status: string } | null;
            const option = v.option as unknown as { label: string; color: string } | null;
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
                    <Badge variant="secondary" className="text-[11px]">
                      {poll.status === "closed" ? "Closed" : "Active"}
                    </Badge>
                    <span className="flex items-center gap-1">
                      Your choice:
                      <span
                        className="font-semibold"
                        style={{ color: option?.color ?? undefined }}
                      >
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
    </div>
  );
}
