"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNumber } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type DailyVotes = { date: string; votes: number };
export type CategorySlice = { name: string; polls: number };
export type MonthlyRow = { month: string; polls: number; votes: number };

const chartColors = [
  "hsl(var(--color-chart-1))",
  "hsl(var(--color-chart-2))",
  "hsl(var(--color-chart-3))",
  "hsl(var(--color-chart-4))",
  "hsl(var(--color-chart-5))",
];

const tooltipStyle = {
  borderRadius: "0.75rem",
  border: "1px solid hsl(var(--color-border))",
  background: "hsl(var(--color-background))",
  fontSize: "0.875rem",
};

export function VotesOverTimeChart({ data }: { data: DailyVotes[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Votes Over Time</CardTitle>
        <CardDescription>Daily vote count for the last 30 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--color-border))"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--color-muted-foreground))" }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--color-muted-foreground))" }}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [formatNumber(Number(v)), "Votes"]}
              />
              <Line
                type="monotone"
                dataKey="votes"
                stroke="hsl(var(--color-chart-1))"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function CategoryDistributionChart({ data }: { data: CategorySlice[] }) {
  const slices = data.filter((d) => d.polls > 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Category Distribution</CardTitle>
        <CardDescription>Share of polls by category</CardDescription>
      </CardHeader>
      <CardContent>
        {slices.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No categorised polls yet.
          </p>
        ) : (
          <>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="polls"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    innerRadius={50}
                    paddingAngle={2}
                  >
                    {slices.map((_, i) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v, n) => [formatNumber(Number(v)), String(n)]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {slices.map((entry, i) => (
                <div
                  key={entry.name}
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: chartColors[i % chartColors.length] }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{entry.name}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function MonthlyGrowthChart({ data }: { data: MonthlyRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Monthly Growth</CardTitle>
        <CardDescription>Polls created vs votes recorded by month</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--color-border))"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--color-muted-foreground))" }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--color-muted-foreground))" }}
              />
              <Tooltip
                cursor={{ fill: "hsl(var(--color-muted))", opacity: 0.4 }}
                contentStyle={tooltipStyle}
              />
              <Bar dataKey="polls" fill="hsl(var(--color-chart-1))" radius={[6, 6, 0, 0]} />
              <Bar dataKey="votes" fill="hsl(var(--color-chart-2))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function SignupsChart({ data }: { data: DailyVotes[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">User Engagement Trend</CardTitle>
        <CardDescription>New user signups over the last 30 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="engagementGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--color-chart-5))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--color-chart-5))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--color-border))"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--color-muted-foreground))" }}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: "hsl(var(--color-muted-foreground))" }}
              />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatNumber(Number(v)), "Signups"]} />
              <Area
                type="monotone"
                dataKey="votes"
                stroke="hsl(var(--color-chart-5))"
                strokeWidth={2.5}
                fill="url(#engagementGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
