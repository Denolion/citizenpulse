"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Plus, Search, Trash2, RefreshCw, Globe, Lock, Pencil } from "lucide-react";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient, isSupabaseConfigured } from "@/lib/supabase";

type PollStatus = "active" | "closed" | "draft";
type PollRow = {
  id: string;
  question: string;
  country: string;
  status: PollStatus;
  visibility: "public" | "private";
  created_at: string;
  votes_count: number;
  category: { name: string } | null;
};

type StatusFilter = "all" | PollStatus;
const statusFilters: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Closed", value: "closed" },
  { label: "Draft", value: "draft" },
];
const statusBadgeClass: Record<PollStatus, string> = {
  active: "bg-green-100 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
  draft: "bg-amber-100 text-amber-700 border-amber-200",
};

export default function ManagePollsPage() {
  const [polls, setPolls] = useState<PollRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPolls = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!isSupabaseConfigured) {
      setError("Supabase is not configured. Check the Vercel environment variables.");
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const { data: admin, error: adminError } = await supabase.rpc("is_admin");
    if (adminError || admin !== true) {
      setError(adminError?.message || "Your signed-in account does not have active admin privileges.");
      setLoading(false);
      return;
    }
    const { data, error: queryError } = await supabase
      .from("polls")
      .select("id, question, country, status, visibility, created_at, votes_count, category:categories(name)")
      .order("created_at", { ascending: false });
    if (queryError) {
      setError(queryError.message);
      setPolls([]);
    } else {
      setPolls((data ?? []) as unknown as PollRow[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadPolls(); }, [loadPolls]);

  async function changeStatus(poll: PollRow, status: PollStatus) {
    setBusyId(poll.id);
    setError("");
    setNotice("");
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("polls")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", poll.id);
    if (updateError) setError(updateError.message);
    else {
      setNotice(status === "active" ? "Poll published successfully." : status === "closed" ? "Poll closed." : "Poll moved to draft.");
      await loadPolls();
    }
    setBusyId(null);
  }

  async function deletePoll(poll: PollRow) {
    if (!window.confirm("Permanently delete this poll and its options and votes? This cannot be undone.")) return;
    setBusyId(poll.id);
    setError("");
    const supabase = createClient();
    const { error: deleteError } = await supabase.from("polls").delete().eq("id", poll.id);
    if (deleteError) setError(deleteError.message);
    else {
      setPolls((current) => current.filter((item) => item.id !== poll.id));
      setNotice("Poll deleted.");
    }
    setBusyId(null);
  }

  const filteredPolls = useMemo(() => polls.filter((poll) => {
    const matchesSearch = poll.question.toLowerCase().includes(search.toLowerCase()) ||
      (poll.category?.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      poll.country.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (statusFilter === "all" || poll.status === statusFilter);
  }), [polls, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Manage Polls</h1>
          <p className="mt-1 text-sm text-muted-foreground">View, publish, close, and delete polls stored in Supabase.</p>
        </div>
        <Button asChild className="gap-1.5">
          <Link href="/admin/polls/create"><Plus className="h-4 w-4" />Create Poll</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" placeholder="Search by question, category, or country…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 border-border/70 bg-muted/40 pl-9 pr-4" aria-label="Search polls" />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:inline-flex"><Filter className="h-4 w-4" />Filter:</span>
            <div className="flex items-center gap-1.5">
              {statusFilters.map((filter) => (
                <button key={filter.value} type="button" onClick={() => setStatusFilter(filter.value)} aria-pressed={statusFilter === filter.value} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium transition-colors", statusFilter === filter.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground")}>{filter.label}</button>
              ))}
            </div>
          </div>
          <Button type="button" variant="outline" size="icon" onClick={() => void loadPolls()} disabled={loading} aria-label="Refresh polls"><RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} /></Button>
        </CardContent>
      </Card>

      {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-lg">Polls <span className="ml-1 text-sm font-normal text-muted-foreground">({filteredPolls.length})</span></CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading polls from Supabase…</p> :
            filteredPolls.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No polls found. Try another filter or create a poll.</p> : (
              <div className="space-y-3">
                {filteredPolls.map((poll) => (
                  <div key={poll.id} className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">{poll.question}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="secondary">{poll.category?.name ?? "Uncategorized"}</Badge>
                        <span>{poll.country}</span><span>•</span><span>{formatDate(poll.created_at)}</span><span>•</span><span>{formatNumber(poll.votes_count)} votes</span>
                        <Badge variant="outline" className={cn("capitalize", statusBadgeClass[poll.status])}>{poll.status}</Badge>
                        <span className="inline-flex items-center gap-1">{poll.visibility === "public" ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}{poll.visibility}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild size="sm" variant="outline"><Link href={`/admin/polls/${poll.id}/edit`}><Pencil className="mr-1 h-3.5 w-3.5"/>Edit</Link></Button>
                      {poll.status !== "active" && <Button size="sm" onClick={() => void changeStatus(poll, "active")} disabled={busyId === poll.id}>Publish</Button>}
                      {poll.status === "active" && <Button size="sm" variant="outline" onClick={() => void changeStatus(poll, "closed")} disabled={busyId === poll.id}>Close</Button>}
                      {poll.status === "closed" && <Button size="sm" variant="outline" onClick={() => void changeStatus(poll, "draft")} disabled={busyId === poll.id}>Move to draft</Button>}
                      <Button size="sm" variant="outline" className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => void deletePoll(poll)} disabled={busyId === poll.id}><Trash2 className="h-3.5 w-3.5" />Delete</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
