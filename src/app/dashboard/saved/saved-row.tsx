"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bookmark, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

export function SavedPollRow({
  savedId,
  pollId,
  children,
}: {
  savedId: string;
  pollId: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);

  const remove = async () => {
    setRemoving(true);
    const supabase = createClient();
    await supabase.from("saved_polls").delete().eq("id", savedId);
    router.refresh();
  };

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/60">
      <Link href={`/polls/${pollId}`} className="flex min-w-0 flex-1 items-start gap-3">
        {children}
      </Link>
      <button
        type="button"
        onClick={remove}
        disabled={removing}
        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Remove from saved"
      >
        {removing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Bookmark className="h-4 w-4 fill-current" />
        )}
      </button>
    </div>
  );
}
