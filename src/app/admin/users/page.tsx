import { createClient, requireAdmin } from "@/lib/supabase/server";
import { Search } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserActionsMenu } from "./user-actions";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, username, country, role, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  let rows = profiles ?? [];

  if (params.q) {
    const q = params.q.toLowerCase();
    rows = rows.filter(
      (p) =>
        (p.full_name ?? "").toLowerCase().includes(q) ||
        (p.username ?? "").toLowerCase().includes(q)
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Manage Users
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {rows.length} registered users.
        </p>
      </div>

      <form action="/admin/users" className="flex gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search by name or username…"
            className="pl-9"
            aria-label="Search users"
          />
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No users found.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {rows.map((u) => (
                <div key={u.id} className="flex items-center gap-4 p-4 transition-colors hover:bg-muted/40">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {u.full_name || u.username || "Unnamed user"}
                      {u.role === "admin" && (
                        <Badge className="ml-2 bg-primary/15 text-[10px] text-primary">
                          admin
                        </Badge>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {u.username ? `@${u.username} · ` : ""}
                      {u.country || "Unknown country"} · joined {formatDate(u.created_at)}
                    </p>
                  </div>
                  <Badge
                    variant={u.status === "active" ? "secondary" : "destructive"}
                  >
                    {u.status}
                  </Badge>
                  <UserActionsMenu userId={u.id} status={u.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
