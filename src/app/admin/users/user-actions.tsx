"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase/browser";

export function UserActionsMenu({
  userId,
  status,
}: {
  userId: string;
  status: "active" | "suspended";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const setStatus = async (newStatus: "active" | "suspended") => {
    setBusy(true);
    const supabase = createClient();
    await supabase.from("profiles").update({ status: newStatus }).eq("id", userId);
    setBusy(false);
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="User actions"
          disabled={busy}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {status === "active" ? (
          <DropdownMenuItem onClick={() => setStatus("suspended")}>
            <ShieldOff className="h-4 w-4" />
            Suspend user
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => setStatus("active")}>
            <ShieldCheck className="h-4 w-4" />
            Unsuspend user
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
