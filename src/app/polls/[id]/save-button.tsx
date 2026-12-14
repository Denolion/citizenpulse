"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function SaveButton({
  pollId,
  initiallySaved,
  signedIn,
}: {
  pollId: string;
  initiallySaved: boolean;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!signedIn) {
      router.push(`/login?next=/polls/${pollId}`);
      return;
    }
    setBusy(true);
    const supabase = createClient();
    if (saved) {
      await supabase.from("saved_polls").delete().eq("poll_id", pollId);
      setSaved(false);
    } else {
      await supabase.from("saved_polls").insert({ poll_id: pollId });
      setSaved(true);
    }
    setBusy(false);
    router.refresh();
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn("gap-2", saved && "text-primary")}
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved polls" : "Save poll"}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Bookmark className={cn("h-4 w-4", saved && "fill-current")} />
      )}
      {saved ? "Saved" : "Save"}
    </Button>
  );
}
