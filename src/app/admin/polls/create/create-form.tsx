"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, AlertCircle, ImagePlus } from "lucide-react";
import type { CategoryData } from "@/lib/polls";
import { africanCountries } from "@/lib/countries";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DEFAULT_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

type OptionDraft = { label: string; color: string; imageUrl: string | null };

export function CreatePollForm({
  categories,
  isAdmin,
}: {
  categories: CategoryData[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [country, setCountry] = useState("Continental");
  const [pollKind, setPollKind] = useState<"yes_no" | "candidate" | "opinion">("opinion");
  const [pollType, setPollType] = useState<"single_choice" | "multiple_choice">("single_choice");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [expiresAt, setExpiresAt] = useState("");
  const [options, setOptions] = useState<OptionDraft[]>([
    { label: "", color: DEFAULT_COLORS[0], imageUrl: null },
    { label: "", color: DEFAULT_COLORS[1], imageUrl: null },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setOption = (i: number, patch: Partial<OptionDraft>) => {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));
  };

  const addOption = () => {
    if (options.length >= 10) return;
    setOptions((prev) => [
      ...prev,
      { label: "", color: DEFAULT_COLORS[prev.length % DEFAULT_COLORS.length], imageUrl: null },
    ]);
  };

  const removeOption = (i: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, idx) => idx !== i));
  };

  const uploadImage = async (file: File, index: number) => {
    setUploadingIndex(index);
    setError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `poll-images/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("poll-images")
      .upload(path, file, { contentType: file.type });

    if (uploadError) {
      setError(
        "Image upload failed. Make sure a public storage bucket named 'poll-images' exists, or submit without images."
      );
      setUploadingIndex(null);
      return;
    }

    const { data } = supabase.storage.from("poll-images").getPublicUrl(path);
    setOption(index, { imageUrl: data.publicUrl });
    setUploadingIndex(null);
  };

  const applyPreset = (kind: "yes_no" | "candidate" | "opinion") => {
    setPollKind(kind);
    if (kind === "yes_no") {
      setOptions([
        { label: "Yes", color: DEFAULT_COLORS[1], imageUrl: null },
        { label: "No", color: DEFAULT_COLORS[3], imageUrl: null },
      ]);
    } else if (kind === "opinion" && options.length < 3) {
      setOptions((prev) => [
        ...prev,
        { label: "Not sure", color: DEFAULT_COLORS[2], imageUrl: null },
      ]);
    }
  };

  const handleSubmit = async (status: "draft" | "active") => {
    setError(null);

    if (!question.trim()) {
      setError("Poll question is required.");
      return;
    }
    const validOptions = options.filter((o) => o.label.trim());
    if (validOptions.length < 2) {
      setError("At least two options are required.");
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const { data: pollId, error: rpcError } = await supabase.rpc(
      "create_poll_with_options",
      {
        p_question: question.trim(),
        p_description: description.trim(),
        p_category_id: categoryId || null,
        p_country: country,
        p_poll_type: pollType,
        p_poll_kind: pollKind,
        p_visibility: visibility,
        p_status: status,
        p_starts_at: null,
        p_expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        p_options: validOptions.map((o, i) => ({
          label: o.label.trim(),
          color: o.color,
          image_url: o.imageUrl,
          position: i,
        })),
      }
    );

    if (rpcError) {
      setSaving(false);
      setError(
        rpcError.message.includes("payment")
          ? "A payment is required before creating polls."
          : "Could not create the poll. Please try again."
      );
      return;
    }

    router.push(`/polls/${pollId}`);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Poll details</CardTitle>
          <CardDescription>What are you asking voters?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="question">Poll question *</Label>
            <Input
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Should your city invest more in public transport?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context so voters understand the background."
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country / scope</Label>
              <select
                id="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="Continental">🌍 Continental (all of Africa)</option>
                {africanCountries.map((c) => (
                  <option key={c.code} value={c.name}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="pollKind">Poll style</Label>
              <select
                id="pollKind"
                value={pollKind}
                onChange={(e) => applyPreset(e.target.value as typeof pollKind)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="opinion">General opinion</option>
                <option value="yes_no">Yes / No</option>
                <option value="candidate">Candidate election</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pollType">Voting type</Label>
              <select
                id="pollType"
                value={pollType}
                onChange={(e) => setPollType(e.target.value as typeof pollType)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="single_choice">Single choice</option>
                <option value="multiple_choice">Multiple choice</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="visibility">Visibility</Label>
              <select
                id="visibility"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as typeof visibility)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 max-w-xs">
            <Label htmlFor="expiresAt">Closing date (optional)</Label>
            <Input
              id="expiresAt"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Options / candidates</CardTitle>
          <CardDescription>
            Between 2 and 10. Add a photo and pick the result-bar color for each.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {options.map((opt, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: opt.color }}>
                {String.fromCharCode(65 + i)}
              </span>
              <Input
                value={opt.label}
                onChange={(e) => setOption(i, { label: e.target.value })}
                placeholder={`Option ${i + 1}${pollKind === "candidate" ? " (candidate name)" : ""}`}
                className="flex-1"
              />
              <input
                type="color"
                value={opt.color}
                onChange={(e) => setOption(i, { color: e.target.value })}
                className="h-10 w-14 cursor-pointer rounded border border-input bg-background"
                aria-label={`Color for option ${i + 1}`}
              />
              <input
                ref={uploadingIndex === i ? fileInputRef : undefined}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImage(file, i);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingIndex === i}
                aria-label="Upload photo"
              >
                {uploadingIndex === i ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : opt.imageUrl ? (
                  <ImagePlus className="h-4 w-4 text-secondary" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => removeOption(i)}
                disabled={options.length <= 2}
                aria-label="Remove option"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          <Button type="button" variant="outline" onClick={addOption} disabled={options.length >= 10} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Add option
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => handleSubmit("active")} disabled={saving} className="gap-1.5">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Publish poll
        </Button>
        <Button onClick={() => handleSubmit("draft")} disabled={saving} variant="outline" className="gap-1.5">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save as draft
        </Button>
      </div>
    </div>
  );
}
