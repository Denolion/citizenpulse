"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import type { PollData } from "@/lib/polls";
import { PollCard } from "@/components/poll-card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

type Filter = { value: string; label: string };

export function PollsBrowser({
  polls,
  counts,
  filters,
}: {
  polls: PollData[];
  counts: Record<string, number>;
  filters: readonly Filter[];
}) {
  const [tab, setTab] = useState("all");

  const filtered = polls.filter((p) => {
    if (tab === "all") return true;
    return p.status === tab;
  });

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <TabsList className="h-11 w-full justify-start overflow-x-auto sm:w-auto">
          {filters.map((filter) => (
            <TabsTrigger
              key={filter.value}
              value={filter.value}
              className="gap-1.5 px-4 py-2 text-sm"
            >
              {filter.label}
              <span className="rounded-full bg-muted-foreground/15 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                {counts[filter.value] ?? 0}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      <TabsContent value={tab} className="mt-0">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-6 py-20 text-center">
            <BarChart3 className="h-10 w-10 text-muted-foreground/50" />
            <p className="mt-4 text-sm font-medium text-foreground">
              No polls match this filter yet.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a different filter or check back soon.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
