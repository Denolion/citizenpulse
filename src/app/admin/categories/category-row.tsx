"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import type { CategoryData } from "@/lib/polls";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CategoryRow({ category }: { category: CategoryData }) {
  const router = useRouter();
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const update = async () => {
    setBusy(true);
    const supabase = createClient();
    await supabase
      .from("categories")
      .update({ name, description })
      .eq("id", category.id);
    setBusy(false);
    router.refresh();
  };

  const remove = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      window.setTimeout(() => setConfirmDelete(false), 4000);
      return;
    }
    setBusy(true);
    const supabase = createClient();
    await supabase.from("categories").delete().eq("id", category.id);
    setBusy(false);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <Input value={name} onChange={(e) => setName(e.target.value)} className="sm:max-w-[180px]" aria-label="Category name" />
      <Input value={description} onChange={(e) => setDescription(e.target.value)} className="flex-1" aria-label="Category description" />
      <div className="flex gap-2">
        <Button onClick={update} disabled={busy} size="sm" variant="outline">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
        </Button>
        <Button onClick={remove} disabled={busy} size="sm" variant="outline" className="text-destructive">
          <Trash2 className="h-4 w-4" />
          {confirmDelete ? "Confirm?" : ""}
        </Button>
      </div>
    </div>
  );
}
