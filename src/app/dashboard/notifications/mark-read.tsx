"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";

export function MarkAllRead() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const markAll = async () => {
    setLoading(true);
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("read", false);
    setLoading(false);
    router.refresh();
  };

  return (
    <Button
      variant="outline"
      onClick={markAll}
      disabled={loading}
      size="sm"
      className="gap-1.5"
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
      Mark all read
    </Button>
  );
}
