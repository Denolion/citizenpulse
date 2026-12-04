"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { categories } from "@/lib/data";
import { createClient, isSupabaseConfigured } from "@/lib/supabase";

export default function CreatePollPage() {
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [country, setCountry] = useState("Continental");
  const [category, setCategory] = useState(categories[0]?.name ?? "General");
  const [kind, setKind] = useState("opinion");
  const [status, setStatus] = useState("draft");
  const [expiresAt, setExpiresAt] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const choices = options.map((item) => item.trim()).filter(Boolean);
    if (question.trim().length < 8) {
      setMessage("Please enter a question with at least 8 characters.");
      return;
    }
    if (choices.length < 2) {
      setMessage("Add at least two answer options.");
      return;
    }
    if (coverFile && (!coverFile.type.startsWith("image/") || coverFile.size > 5 * 1024 * 1024)) {
      setMessage("Choose an image file no larger than 5 MB.");
      return;
    }
    if (!isSupabaseConfigured) {
      setMessage("Supabase is not configured. Check your Vercel environment variables.");
      return;
    }

    try {
      const supabase = createClient();
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData.user) {
        setMessage("You must be logged in to create a poll.");
        return;
      }

      const { data: categoryData, error: categoryError } = await supabase
        .from("categories")
        .select("id")
        .eq("name", category)
        .maybeSingle();
      if (categoryError) throw categoryError;
      if (!categoryData) {
        setMessage(`Category "${category}" was not found in Supabase. Please ensure your categories table is seeded with the app's category names.`);
        return;
      }

      const pollOptions = choices.map((label, index) => ({
        label,
        position: index,
        color: "#10b981",
        image_url: null,
      }));

      const { data: pollId, error: pollError } = await supabase.rpc(
        "create_poll_with_options",
        {
          p_question: question.trim(),
          p_description: description.trim(),
          p_category_id: categoryData.id,
          p_country: country,
          p_poll_type: "single_choice",
          p_poll_kind: kind,
          p_visibility: "public",
          p_status: status,
          p_starts_at: null,
          p_expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
          p_options: pollOptions,
        }
      );
      if (pollError) throw pollError;

      if (coverFile) {
        const extension = coverFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `covers/${pollId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("poll-images").upload(path, coverFile, { upsert: false, contentType: coverFile.type });
        if (uploadError) throw new Error(`Poll was created, but its cover image could not be uploaded: ${uploadError.message}`);
        const { data: imageData } = supabase.storage.from("poll-images").getPublicUrl(path);
        const { error: imageUpdateError } = await supabase.from("polls").update({ cover_image_url: imageData.publicUrl }).eq("id", pollId);
        if (imageUpdateError) throw new Error(`Poll was created and image uploaded, but could not be linked: ${imageUpdateError.message}`);
      }

      setMessage(`Poll successfully saved to Supabase! Poll ID: ${pollId}`);
      setQuestion("");
      setDescription("");
      setOptions(["", ""]);
      setCoverFile(null);
      setExpiresAt("");
    } catch (error) {
      console.error("Poll creation error:", error);
      const detail = error instanceof Error ? error.message : "An unexpected error occurred.";
      setMessage(`Could not create poll: ${detail}`);
    }
  }

  return <div className="mx-auto max-w-3xl space-y-6">
    <div className="flex items-center gap-3"><Button asChild variant="outline" size="icon"><Link href="/admin/polls"><ArrowLeft className="h-4 w-4" /></Link></Button><div><h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Create Poll</h1><p className="mt-1 text-sm text-muted-foreground">Create a new question for the CitizenPulse community.</p></div></div>
    <Card><CardHeader><CardTitle className="text-lg">Poll details</CardTitle></CardHeader><CardContent><form onSubmit={submit} className="space-y-5">
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="question">Poll question *</label><Input id="question" required minLength={8} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="What would you like to ask?" /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="description">Description</label><textarea id="description" value={description} onChange={e=>setDescription(e.target.value)} rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="Add context or instructions for voters (optional)" /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="cover-image">Poll cover image (optional)</label><Input id="cover-image" type="file" accept="image/*" onChange={e=>setCoverFile(e.target.files?.[0] ?? null)} /><p className="text-xs text-muted-foreground">This featured image appears on the home page poll card and poll page. Maximum 5 MB.</p>{coverFile && <p className="text-xs text-muted-foreground">Selected: {coverFile.name}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><label className="text-sm font-medium">Category</label><select value={category} onChange={e=>setCategory(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{categories.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</select></div><div className="space-y-2"><label className="text-sm font-medium">Country / Region</label><Input value={country} onChange={e=>setCountry(e.target.value)} placeholder="e.g. Kenya or Continental" /></div></div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><label className="text-sm font-medium">Poll type</label><select value={kind} onChange={e=>setKind(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="opinion">General opinion</option><option value="candidate">Candidate / multi-option</option><option value="yes_no">Yes / No</option></select></div><div className="space-y-2"><label className="text-sm font-medium">Initial status</label><select value={status} onChange={e=>setStatus(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="draft">Save as draft</option><option value="active">Active</option></select></div></div>
      <div className="space-y-3"><div><h2 className="text-sm font-semibold">Answer options *</h2><p className="text-xs text-muted-foreground">Provide at least two choices.</p></div>{options.map((option,index)=><div key={index} className="flex gap-2"><Input aria-label={`Option ${index+1}`} value={option} onChange={e=>setOptions(old=>old.map((v,i)=>i===index?e.target.value:v))} placeholder={`Option ${index+1}`} /><Button type="button" variant="ghost" size="icon" disabled={options.length<=2} onClick={()=>setOptions(old=>old.filter((_,i)=>i!==index))} aria-label="Remove option"><Trash2 className="h-4 w-4" /></Button></div>)}<Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={()=>setOptions(old=>[...old,""])}><Plus className="h-4 w-4"/>Add option</Button></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="expires">Closing date (optional)</label><Input id="expires" type="datetime-local" value={expiresAt} onChange={e=>setExpiresAt(e.target.value)} min={new Date().toISOString().slice(0,16)} /></div>
      {message && <p role="status" className="rounded-md bg-muted p-3 text-sm text-foreground">{message}</p>}
      <div className="flex flex-wrap gap-3"><Button type="submit">Save Poll</Button><Button asChild type="button" variant="outline"><Link href="/admin/polls">Cancel</Link></Button></div>
    </form></CardContent></Card>
    <p className="text-xs text-muted-foreground">Polls are saved in Supabase and can be managed across devices.</p>
  </div>;
}
