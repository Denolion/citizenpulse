"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Users, Clock, BarChart3 } from "lucide-react";
import type { PollData } from "@/lib/polls";
import { countryFlag } from "@/lib/countries";
import { cn, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function daysLeftOf(poll: PollData): number | null {
  if (!poll.expires_at) return null;
  const diff = new Date(poll.expires_at).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function PollCard({ poll }: { poll: PollData }) {
  const flag = countryFlag(poll.country);

  // Real percentages from actual vote counts; zero votes handled safely.
  const optionsWithPct = useMemo(() => {
    const opts = poll.poll_options ?? [];
    const total = opts.reduce((sum, o) => sum + o.votes_count, 0);
    return opts
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((o) => ({
        ...o,
        percentage: total > 0 ? Math.round((o.votes_count / total) * 100) : 0,
      }));
  }, [poll.poll_options]);

  const closed = poll.status === "closed";
  const daysLeft = daysLeftOf(poll);

  return (
    <Link href={`/polls/${poll.id}`} className="block">
      <Card
        className={cn(
          "group relative flex h-full flex-col overflow-hidden transition-all duration-300",
          "hover:-translate-y-1 hover:shadow-premium-lg"
        )}
      >
        {poll.cover_image_url && <img src={poll.cover_image_url} alt="" className="aspect-video w-full object-cover" />}
        <div className="flex items-center justify-between gap-2 p-5 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl leading-none" aria-hidden="true">
              {flag}
            </span>
            <span className="text-sm font-medium text-foreground">{poll.country}</span>
          </div>
          {closed ? (
            <Badge variant="secondary">Closed</Badge>
          ) : (
            <Badge className="gap-1 bg-red-500 text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              Live
            </Badge>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5 pt-4">
          {poll.category && (
            <Badge variant="outline" className="mb-3 w-fit">
              {poll.category.name}
            </Badge>
          )}

          <h3 className="mb-4 text-base font-semibold leading-snug text-foreground text-balance">
            {poll.question}
          </h3>

          <div className="flex flex-1 flex-col gap-2">
            {optionsWithPct.slice(0, 4).map((option, index) => {
              const isLeading =
                index ===
                optionsWithPct.reduce(
                  (best, o, i, arr) => (o.percentage > arr[best].percentage ? i : best),
                  0
                );

              return (
                <div
                  key={option.id}
                  className="relative overflow-hidden rounded-lg border border-border px-3 py-2.5"
                >
                  <div
                    className="absolute inset-y-0 left-0 rounded-lg opacity-20 transition-all duration-700 ease-out"
                    style={{
                      width: `${option.percentage}%`,
                      backgroundColor: option.color,
                    }}
                  />
                  <div className="relative flex items-center justify-between gap-3 text-sm font-medium">
                    <span className="flex items-center gap-2">
                      {option.image_url ? <img src={option.image_url} alt={option.label} className="h-7 w-7 shrink-0 rounded-full object-cover" /> : <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white" style={{ backgroundColor: option.color }}>{String.fromCharCode(65 + index)}</span>}
                      <span className="text-foreground">{option.label}</span>
                      {isLeading && option.percentage > 0 && (
                        <span className="ml-1 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                          Leading
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-foreground">
                      {option.percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
            {optionsWithPct.length === 0 && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <BarChart3 className="h-3.5 w-3.5" />
                Options coming soon
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {formatNumber(poll.votes_count)} votes
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {closed
                ? "Closed"
                : daysLeft === null
                  ? "Open"
                  : `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default PollCard;
