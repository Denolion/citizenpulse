import Link from "next/link";
import { Bookmark, BarChart3 } from "lucide-react";
import { createClient, requireUser } from "@/lib/supabase/server";
import { countryFlag } from "@/lib/countries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { SavedPollRow } from "./saved-row";

export default async function SavedPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: saved } = await supabase
    .from("saved_polls")
    .select(
      `id, poll_id, created_at,
       poll:polls(id, question, status, country, votes_count, expires_at, category:categories(name))`
    )
    .eq("user_id", user?.id ?? "")
    .order("created_at", { ascending: false });

  const rows = (saved ?? []).filter((s) => s.poll);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Saved Polls</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Polls you bookmarked to revisit.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Bookmarked</CardTitle>
          <CardDescription>{rows.length} saved</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Bookmark className="h-10 w-10 text-muted-foreground/50" />
              <p className="mt-4 text-sm font-medium text-foreground">Nothing saved yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Bookmark polls from their detail page to find them here.
              </p>
              <Button asChild className="mt-6 gap-2">
                <Link href="/polls">Browse polls</Link>
              </Button>
            </div>
          )}
          {rows.map((s) => {
            const poll = s.poll as unknown as {
              id: string;
              question: string;
              status: string;
              country: string;
              votes_count: number;
              expires_at: string | null;
              category: { name: string } | null;
            };
            return (
              <SavedPollRow key={s.id} savedId={s.id} pollId={poll.id}>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium text-foreground">
                    {poll.question}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {poll.category && (
                      <Badge variant="secondary" className="text-[11px]">
                        {poll.category.name}
                      </Badge>
                    )}
                    <span>{countryFlag(poll.country)} {poll.country}</span>
                    <span aria-hidden="true">•</span>
                    <Badge variant="outline" className="text-[11px]">
                      {poll.status === "closed" ? "Closed" : "Active"}
                    </Badge>
                  </div>
                </div>
              </SavedPollRow>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
