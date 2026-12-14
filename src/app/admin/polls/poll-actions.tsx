"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MoreHorizontal, Loader2, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/browser";

export function PollActionsMenu({
  pollId,
  status,
}: {
  pollId: string;
  status: "draft" | "active" | "closed";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const updateStatus = async (newStatus: "draft" | "active" | "closed") => {
    setBusy(true);
    const supabase = createClient();
    await supabase.from("polls").update({ status: newStatus }).eq("id", pollId);
    setBusy(false);
    router.refresh();
  };

  const deletePoll = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 4000);
      return;
    }
    setBusy(true);
    const supabase = createClient();
    await supabase.from("polls").delete().eq("id", pollId);
    setBusy(false);
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Poll actions"
          disabled={busy}
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MoreHorizontal className="h-4 w-4" />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {status !== "active" && (
          <DropdownMenuItem onClick={() => updateStatus("active")}>
            Publish
          </DropdownMenuItem>
        )}
        {status === "active" && (
          <DropdownMenuItem onClick={() => updateStatus("closed")}>
            Close poll
          </DropdownMenuItem>
        )}
        {status !== "draft" && (
          <DropdownMenuItem onClick={() => updateStatus("draft")}>
            Revert to draft
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href={`/polls/${pollId}/results`}>View results</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={deletePoll}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
          {confirmDelete ? "Confirm delete?" : "Delete poll"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
