import { createClient, requireAdmin } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ReportActions } from "./report-actions";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: reports } = await supabase
    .from("reports")
    .select(
      `id, reason, details, status, created_at,
       poll:polls(id, question),
       profiles(full_name, username)`
    )
    .order("created_at", { ascending: false })
    .limit(100);

  type ReportRow = {
    id: string;
    reason: string;
    details: string | null;
    status: string;
    created_at: string;
    poll: { id: string; question: string } | null;
    profiles: { full_name: string | null; username: string | null } | null;
  };
  const rows = (reports ?? []) as unknown as ReportRow[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Reports & Moderation
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {rows.filter((r) => r.status === "open").length} open · {rows.length} total
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No reports yet — the platform is running clean.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {rows.map((r) => {
                const poll = r.poll;
                const reporter = r.profiles;
                return (
                  <div key={r.id} className="flex items-start gap-4 p-4 transition-colors hover:bg-muted/40">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">{r.reason}</p>
                      {r.details && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{r.details}</p>
                      )}
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {poll ? `Poll: ${poll.question}` : "Poll removed"} ·
                        {" "}by {reporter?.full_name || reporter?.username || "anonymous"} ·
                        {" "}{formatDate(r.created_at)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        r.status === "open"
                          ? "destructive"
                          : r.status === "resolved"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {r.status}
                    </Badge>
                    <ReportActions reportId={r.id} status={r.status} />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
