"use client";

import Link from "next/link";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from "recharts";
import { Activity } from "lucide-react";
import type { PollData } from "@/lib/polls";
import { countryFlag } from "@/lib/countries";
import { formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CHART_COLORS = [
  "hsl(var(--color-chart-1))",
  "hsl(var(--color-chart-2))",
  "hsl(var(--color-chart-3))",
  "hsl(var(--color-chart-4))",
  "hsl(var(--color-chart-5))",
];

function ResultChartCard({ poll }: { poll: PollData }) {
  const options = (poll.poll_options ?? []).slice(0, 5);
  const total = poll.votes_count || 1;
  const data = options.map((o) => ({
    label: o.label,
    value: Math.round((o.votes_count / total) * 100),
  }));
  const leading = [...options].sort((a, b) => b.votes_count - a.votes_count)[0];
  const leadingPct = leading ? Math.round((leading.votes_count / total) * 100) : 0;

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            {countryFlag(poll.country)} {poll.country}
          </span>
          <span className="text-xs font-medium text-muted-foreground">
            {formatNumber(poll.votes_count)} responses
          </span>
        </div>
        <Link href={`/polls/${poll.id}`} className="group">
          <CardTitle className="text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {poll.question}
          </CardTitle>
        </Link>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {poll.votes_count === 0 ? (
          <p className="flex h-56 items-center justify-center text-center text-sm text-muted-foreground">
            No votes yet — be the first to vote.
          </p>
        ) : (
          <div className="flex h-56 items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 4, right: 36, bottom: 4, left: 8 }}
              >
                <XAxis type="number" hide domain={[0, 100]} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={120}
                  tick={{ fontSize: 11, fill: "hsl(var(--color-muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "hsl(var(--color-muted))", opacity: 0.4 }}
                  contentStyle={{
                    borderRadius: "0.75rem",
                    border: "1px solid hsl(var(--color-border))",
                    background: "hsl(var(--color-background))",
                    fontSize: "0.875rem",
                  }}
                  formatter={(v) => [`${v}%`, "Share"]}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={22}>
                  {data.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                  <LabelList
                    dataKey="value"
                    position="right"
                    formatter={(v: unknown) => `${v}%`}
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      fill: "hsl(var(--color-foreground))",
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {leading && poll.votes_count > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-primary/5 px-3 py-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Activity className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs text-muted-foreground">
              Leading:{" "}
              <span className="font-semibold text-foreground">{leading.label}</span> ({leadingPct}%)
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function LiveResults({ polls }: { polls: PollData[] }) {
  // Three most-voted active polls with at least two options.
  const featured = polls
    .filter((p) => (p.poll_options?.length ?? 0) >= 2)
    .sort((a, b) => b.votes_count - a.votes_count)
    .slice(0, 3);

  return (
    <section id="live-results" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-8 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
          </span>
          <span className="text-sm font-semibold uppercase tracking-wide text-red-500">
            Live Results
          </span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Real-time citizen sentiment
        </h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Aggregated responses from active polls across the continent, updated
          continuously as citizens vote.
        </p>
      </div>

      {featured.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              No active polls with results yet. Once polls receive votes, live
              results will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((poll) => (
            <ResultChartCard key={poll.id} poll={poll} />
          ))}
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <Badge variant="secondary" className="gap-1.5">
          <Activity className="h-3.5 w-3.5" />
          {formatNumber(polls.reduce((s, p) => s + p.votes_count, 0))} votes across{" "}
          {polls.length} active polls
        </Badge>
      </div>
    </section>
  );
}

export default LiveResults;
