import Link from "next/link";
import { formatDate, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { AdminPollRowData } from "./types";

export function AdminPollRow({
  poll,
  actions,
}: {
  poll: AdminPollRowData;
  actions: React.ReactNode;
}) {
  const author =
    poll.profiles?.full_name || poll.profiles?.username || "Unknown";

  return (
    <div className="flex items-start gap-4 p-4 transition-colors hover:bg-muted/40">
      <div className="min-w-0 flex-1">
        <Link
          href={`/polls/${poll.id}`}
          className="line-clamp-1 text-sm font-medium text-foreground hover:text-primary"
        >
          {poll.question}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge
            variant={
              poll.status === "active"
                ? "default"
                : poll.status === "draft"
                  ? "outline"
                  : "secondary"
            }
            className="text-[11px]"
          >
            {poll.status}
          </Badge>
          {poll.visibility === "private" && (
            <Badge variant="outline" className="text-[11px]">
              private
            </Badge>
          )}
          <span>{poll.category?.name ?? "Uncategorized"}</span>
          <span aria-hidden="true">·</span>
          <span>{poll.country}</span>
          <span aria-hidden="true">·</span>
          <span>{formatNumber(poll.votes_count)} votes</span>
          <span aria-hidden="true">·</span>
          <span>{poll.poll_options.length} options</span>
          <span aria-hidden="true">·</span>
          <span>by {author}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDate(poll.created_at)}</span>
        </div>
      </div>
      <div className="shrink-0">{actions}</div>
    </div>
  );
}
