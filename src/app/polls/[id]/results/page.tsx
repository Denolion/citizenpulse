import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BarChart3, Trophy, Users, Share2 } from "lucide-react";
import { getPoll } from "@/lib/polls";
import { countryFlag } from "@/lib/countries";
import { formatNumber } from "@/lib/utils";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResultsShareButton } from "./share-button";
import { PollResultsChart } from "./results-chart";

export default async function PollResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const poll = await getPoll(id);

  if (!poll || poll.visibility !== "public" || poll.status === "draft") {
    notFound();
  }

  const options = (poll.poll_options ?? [])
    .slice()
    .sort((a, b) => a.position - b.position);
  const totalVotes = options.reduce((sum, o) => sum + o.votes_count, 0);
  const leadingIndex =
    options.length > 0
      ? options.reduce(
          (best, o, i, arr) => (o.votes_count > arr[best].votes_count ? i : best),
          0
        )
      : -1;
  const leading = leadingIndex >= 0 ? options[leadingIndex] : null;
  const leadingPct =
    leading && totalVotes > 0 ? Math.round((leading.votes_count / totalVotes) * 100) : 0;
  const flag = countryFlag(poll.country);

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 pt-28 pb-12 sm:px-6 lg:px-8 lg:pt-32">
          <Link
            href={`/polls/${poll.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to poll
          </Link>

          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="gap-1.5 bg-primary/10 text-primary">
                <BarChart3 className="h-3.5 w-3.5" />
                Results
              </Badge>
              {poll.category && <Badge variant="secondary">{poll.category.name}</Badge>}
              <Badge variant="outline" className="gap-1.5">
                <span className="text-base leading-none" aria-hidden="true">{flag}</span>
                {poll.country}
              </Badge>
            </div>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground text-balance sm:text-3xl lg:text-4xl">
              {poll.question}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {formatNumber(totalVotes)} total votes
              </span>
            </div>
          </div>

          {/* Leading option */}
          {leading && totalVotes > 0 && (
            <Card className="mt-6 overflow-hidden border-primary/30 bg-primary/5">
              <CardContent className="flex items-center gap-4 p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Trophy className="h-6 w-6" />
                </span>
                <div className="flex flex-1 flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                    Leading option
                  </span>
                  <span className="text-lg font-bold text-foreground">{leading.label}</span>
                </div>
                <span className="font-display text-2xl font-bold text-primary sm:text-3xl">
                  {leadingPct}%
                </span>
              </CardContent>
            </Card>
          )}

          <Card className="mt-6">
            <CardContent className="p-5 sm:p-6">
              <PollResultsChart options={options} />
            </CardContent>
          </Card>

          {/* Breakdown */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-foreground">
                Detailed breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              {options.length === 0 || totalVotes === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No votes have been recorded for this poll yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {options.map((option, i) => {
                    const pct = Math.round((option.votes_count / totalVotes) * 100);
                    const isLeading = i === leadingIndex;
                    return (
                      <div
                        key={option.id}
                        className={`relative overflow-hidden rounded-lg border px-4 py-3 ${
                          isLeading ? "border-primary/40 bg-primary/5" : "border-border"
                        }`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 opacity-15 transition-all duration-700"
                          style={{ width: `${pct}%`, backgroundColor: option.color }}
                        />
                        <div className="relative flex items-center justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-2.5">
                            {option.image_url ? <img src={option.image_url} alt={option.label} className="h-10 w-10 rounded-full object-cover" /> : <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />}
                            <span className="text-sm font-medium text-foreground">
                              {option.label}
                            </span>
                            {isLeading && (
                              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                                Leading
                              </span>
                            )}
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {formatNumber(option.votes_count)} votes
                            </span>
                            <span className="text-sm font-bold text-foreground tabular-nums">
                              {pct}%
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <ResultsShareButton />
            <Button asChild className="gap-2">
              <Link href={`/polls/${poll.id}`}>
                <ArrowLeft className="h-4 w-4" />
                View poll
              </Link>
            </Button>
            <Button asChild variant="ghost" className="ml-auto gap-2">
              <Link href="/polls">
                Browse more polls
                <Share2 className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
