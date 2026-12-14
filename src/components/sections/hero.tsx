"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play, ArrowRight, Users } from "lucide-react";
import type { PollData } from "@/lib/polls";
import { countryFlag } from "@/lib/countries";
import { cn, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AfricaIllustration } from "@/components/sections/africa-illustration";

type TimeLeft = { days: number; hours: number; minutes: number; seconds: number };

function calcTimeLeft(target: Date | null): TimeLeft {
  if (!target) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const diff = Math.max(0, target.getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function Hero({
  featured,
  stats,
}: {
  featured: PollData | null;
  stats: { activePolls: number; users: number; countries: number; votes: number };
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    calcTimeLeft(featured?.expires_at ? new Date(featured.expires_at) : null)
  );
  const hasExpiry = Boolean(featured?.expires_at);

  useEffect(() => {
    if (!hasExpiry) return;
    const expires = new Date(featured!.expires_at!);
    const id = setInterval(() => setTimeLeft(calcTimeLeft(expires)), 1000);
    return () => clearInterval(id);
  }, [featured, hasExpiry]);

  const timeSegments = [
    { label: "Days", value: timeLeft.days },
    { label: "Hours", value: timeLeft.hours },
    { label: "Mins", value: timeLeft.minutes },
    { label: "Secs", value: timeLeft.seconds },
  ];

  const statCards = [
    { label: "Active Polls", value: formatNumber(stats.activePolls) },
    { label: "Registered Users", value: formatNumber(stats.users) },
    { label: "Countries Covered", value: String(stats.countries) },
    { label: "Total Votes", value: formatNumber(stats.votes) },
  ];

  return (
    <section className="relative overflow-hidden bg-hero-glow">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pb-24 lg:pt-36">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* Left: copy + featured poll */}
          <div className="flex flex-col items-start">
            <h1
              className="animate-fade-in-up text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
              style={{ animationDelay: "0ms" }}
            >
              Africa&apos;s Voice, <span className="gradient-text">One Poll</span>{" "}
              at a Time
            </h1>

            <p
              className="animate-fade-in-up mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground"
              style={{ animationDelay: "100ms" }}
            >
              Vote, discover public opinion, and explore trends shaping Africa.
            </p>

            <div
              className="animate-fade-in-up mt-7 flex flex-wrap items-center gap-3"
              style={{ animationDelay: "200ms" }}
            >
              <Button asChild size="lg" className="gap-2">
                <Link href="/polls">
                  <Play className="h-4 w-4 fill-current" />
                  Vote Now
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="gap-2">
                <Link href="/signup">
                  Create Poll
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* Featured poll card */}
            {featured && (
              <Card
                className="animate-fade-in-up mt-10 w-full overflow-hidden"
                style={{ animationDelay: "300ms" }}
              >
                <div className="p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Badge className="gap-1.5 bg-red-500 text-white">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                      </span>
                      Live
                    </Badge>
                    <span className="text-xs font-medium text-muted-foreground">
                      {countryFlag(featured.country)} {featured.country}
                    </span>
                  </div>

                  <Link href={`/polls/${featured.id}`} className="group">
                    <h3 className="mb-4 text-lg font-semibold leading-snug text-foreground text-balance transition-colors group-hover:text-primary">
                      {featured.question}
                    </h3>
                  </Link>

                  {/* Top options with real percentages */}
                  <div className="flex flex-col gap-2">
                    {(featured.poll_options ?? []).slice(0, 4).map((option, index) => {
                      const total = featured.votes_count || 1;
                      const pct = Math.round((option.votes_count / total) * 100);
                      return (
                        <div
                          key={option.id}
                          className="relative overflow-hidden rounded-lg border border-border px-3 py-2.5"
                        >
                          <div
                            className="absolute inset-y-0 left-0 rounded-lg bg-primary opacity-15 transition-all duration-700 ease-out"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative flex items-center justify-between gap-3 text-sm font-medium">
                            <span className="flex items-center gap-2">
                              <span
                                className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                                style={{ backgroundColor: option.color || "hsl(var(--color-primary))" }}
                              >
                                {String.fromCharCode(65 + index)}
                              </span>
                              <span className="text-foreground">{option.label}</span>
                            </span>
                            <span className="font-bold text-foreground">{pct}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Countdown + participants */}
                  <div className="mt-5 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                    {hasExpiry ? (
                      <div className="flex items-center gap-2">
                        {timeSegments.map((seg) => (
                          <div
                            key={seg.label}
                            className="flex flex-col items-center rounded-lg bg-muted/60 px-2.5 py-1.5"
                          >
                            <span className="text-base font-bold tabular-nums text-foreground">
                              {String(seg.value).padStart(2, "0")}
                            </span>
                            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                              {seg.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">No end date</span>
                    )}
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {formatNumber(featured.votes_count)} participants
                    </span>
                  </div>

                  <Button asChild className="mt-4 w-full gap-2">
                    <Link href={`/polls/${featured.id}`}>
                      Vote on this poll
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </Card>
            )}
          </div>

          {/* Right: Africa illustration + stats */}
          <div className="relative flex flex-col items-center lg:items-end">
            <AfricaIllustration className="animate-fade-in-up" />
            <div
              className="animate-fade-in-up mt-8 grid w-full max-w-md grid-cols-2 gap-3 sm:grid-cols-4"
              style={{ animationDelay: "400ms" }}
            >
              {statCards.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border bg-card/60 p-3 text-center backdrop-blur-sm"
                >
                  <div className={cn("text-lg font-bold text-foreground")}>{stat.value}</div>
                  <div className="text-[11px] font-medium text-muted-foreground">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
