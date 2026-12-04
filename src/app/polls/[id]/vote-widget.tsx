"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import type { PollData } from "@/lib/polls";
import { createClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Props = { poll: PollData };

export function VoteWidget({ poll }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [voted, setVoted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alreadyVoted, setAlreadyVoted] = useState(false);

  const options = (poll.poll_options ?? [])
    .slice()
    .sort((a, b) => a.position - b.position);
  const totalVotes = options.reduce((sum, o) => sum + o.votes_count, 0);
  const closed = poll.status === "closed";

  // Check whether this user already voted (authenticated only).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase
        .from("votes")
        .select("id")
        .eq("poll_id", poll.id)
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (!cancelled && data) {
        setAlreadyVoted(true);
        setVoted(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [poll.id]);

  const submitVote = async (optionId: string) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pollId: poll.id, optionId }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error ?? "Your vote could not be recorded.");
        return;
      }
      setVoted(true);
      setAlreadyVoted(true);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const leadingIndex = options.reduce(
    (best, o, i, arr) => (o.votes_count > arr[best].votes_count ? i : best),
    0
  );

  if (options.length === 0) {
    return (
      <Card className="mt-6">
        <CardContent className="p-6 text-sm text-muted-foreground">
          This poll has no options yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-6">
      <CardContent className="p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            {voted || closed ? "Results" : "Cast your vote"}
          </h2>
          {(voted || closed) && (
            <Badge className="gap-1.5 bg-secondary text-secondary-foreground">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {closed ? "Closed" : "Vote recorded"}
            </Badge>
          )}
        </div>

        {!voted && !closed && (
          <p className="mb-4 text-sm text-muted-foreground">
            {poll.poll_type === "multiple_choice"
              ? "Select all answers that apply."
              : "Select one answer below."}
          </p>
        )}

        <div className="flex flex-col gap-3">
          {options.map((option, index) => {
            const pct = totalVotes > 0 ? Math.round((option.votes_count / totalVotes) * 100) : 0;
            const isLeading = (voted || closed) && index === leadingIndex && option.votes_count > 0;
            const isSelected = selected === option.id;
            const showResults = voted || closed;

            if (!showResults) {
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => setSelected(option.id)}
                  className={cn(
                    "group/option flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-4 text-left transition-all hover:border-primary/50 hover:bg-muted hover:shadow-sm",
                    isSelected && "border-primary bg-primary/5",
                    selected !== null && !isSelected && "opacity-60"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: option.color }}
                    >
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-sm font-medium text-foreground sm:text-base">
                      {option.label}
                    </span>
                  </span>
                  {isSelected && <CheckCircle2 className="h-5 w-5 text-primary" />}
                </button>
              );
            }

            return (
              <div
                key={option.id}
                className={cn(
                  "relative overflow-hidden rounded-xl border px-4 py-4 transition-all",
                  isSelected ? "border-primary bg-primary/5" : "border-border"
                )}
              >
                <div
                  className="absolute inset-y-0 left-0 rounded-xl opacity-20 transition-all duration-700 ease-out"
                  style={{ width: `${pct}%`, backgroundColor: option.color }}
                />
                <div className="relative flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: option.color }}
                    >
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-sm font-medium text-foreground sm:text-base">
                      {option.label}
                    </span>
                    {isLeading && (
                      <span className="ml-1 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                        Leading
                      </span>
                    )}
                  </span>
                  <span className="text-lg font-bold text-foreground tabular-nums">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {!voted && !closed && (
          <div className="mt-5 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {totalVotes > 0
                ? `${totalVotes.toLocaleString()} votes so far.`
                : "Be the first to vote!"}
            </p>
            <Button
              onClick={() => selected && submitVote(selected)}
              disabled={!selected || submitting}
              className="gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit vote"
              )}
            </Button>
          </div>
        )}

        {(voted || closed) && (
          <div className="mt-5 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {totalVotes > 0
                ? `${totalVotes.toLocaleString()} total votes.`
                : "No votes recorded yet."}
            </p>
            <Button asChild variant="outline" className="gap-2">
              <Link href={`/polls/${poll.id}/results`}>
                View full results
              </Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
