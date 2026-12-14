import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Users, Clock, ChevronRight, BarChart3 } from "lucide-react";
import { createClient, getUser } from "@/lib/supabase/server";
import { getPoll, getPolls } from "@/lib/polls";
import { countryFlag } from "@/lib/countries";
import { formatNumber } from "@/lib/utils";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { PollCard } from "@/components/poll-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { VoteWidget } from "./vote-widget";
import { SaveButton } from "./save-button";

export const dynamic = "force-dynamic";

export default async function PollDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const poll = await getPoll(id);

  if (!poll || poll.visibility !== "public" || poll.status === "draft") {
    notFound();
  }

  const related = (await getPolls({ limit: 4 })).filter((p) => p.id !== poll.id).slice(0, 3);
  const author =
    poll.profiles?.full_name || poll.profiles?.username || "CitizenPulse";
  const flag = countryFlag(poll.country);
  const closed = poll.status === "closed";

  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  let initiallySaved = false;
  if (user) {
    const { data: savedRow } = await supabase
      .from("saved_polls")
      .select("poll_id")
      .eq("poll_id", poll.id)
      .eq("user_id", user.id)
      .maybeSingle();
    initiallySaved = Boolean(savedRow);
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-4 pt-28 pb-12 sm:px-6 lg:px-8 lg:pt-32">
          <Link
            href="/polls"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all polls
          </Link>

          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {poll.category && <Badge variant="secondary">{poll.category.name}</Badge>}
              <Badge variant="outline" className="gap-1.5">
                <span className="text-base leading-none" aria-hidden="true">{flag}</span>
                {poll.country}
              </Badge>
              {closed ? (
                <Badge variant="secondary">Closed</Badge>
              ) : (
                <Badge className="gap-1.5 bg-red-500 text-white">Live</Badge>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground text-balance sm:text-3xl lg:text-4xl">
              {poll.question}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {formatNumber(poll.votes_count)} participants
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {closed
                  ? "Poll closed"
                  : poll.expires_at
                    ? `Closes ${new Date(poll.expires_at).toLocaleDateString()}`
                    : "Open — no end date"}
              </span>
              <span>
                by <span className="font-medium text-foreground">{author}</span>
              </span>
            </div>
          </div>

          {poll.description && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {poll.description}
            </p>
          )}

          <VoteWidget poll={poll} />

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <SaveButton
              pollId={poll.id}
              initiallySaved={initiallySaved}
              signedIn={Boolean(user)}
            />
            <Button asChild variant="ghost" className="ml-auto gap-2">
              <Link href={`/polls/${poll.id}/results`}>
                <BarChart3 className="h-4 w-4" />
                Full results
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>

        {related.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
            <Separator className="mb-10" />
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Related polls
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  More conversations you might be interested in.
                </p>
              </div>
              <Button asChild variant="outline" className="hidden gap-2 sm:inline-flex">
                <Link href="/polls">
                  View all
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((relatedPoll) => (
                <PollCard key={relatedPoll.id} poll={relatedPoll} />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
