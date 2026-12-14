"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AddCategory() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slugify = (s: string) =>
    s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const add = async () => {
    setError(null);
    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const { error: insertError } = await supabase.from("categories").insert({
      name: name.trim(),
      slug: slugify(name),
      description: description.trim(),
    });
    setBusy(false);
    if (insertError) {
      setError(insertError.message.includes("duplicate")
        ? "A category with this name already exists."
        : "Could not add the category.");
      return;
    }
    setName("");
    setDescription("");
    router.refresh();
  };

  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category name"
          aria-label="Category name"
        />
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          aria-label="Category description"
          className="flex-1"
        />
        <Button onClick={add} disabled={busy} className="gap-1.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
