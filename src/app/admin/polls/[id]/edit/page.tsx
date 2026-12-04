"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient, isSupabaseConfigured } from "@/lib/supabase";

type Option = { id?: string; label: string; color: string; image_url: string | null; votes_count: number; position: number };
type Category = { id: string; name: string };

const defaultColors = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#ea580c", "#0891b2", "#be123c", "#4f46e5"];

export default function EditPollPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pollId = params.id;
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [country, setCountry] = useState("Continental");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [kind, setKind] = useState("opinion");
  const [status, setStatus] = useState("draft");
  const [visibility, setVisibility] = useState("public");
  const [expiresAt, setExpiresAt] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isSupabaseConfigured) { setError("Supabase is not configured."); setLoading(false); return; }
      const supabase = createClient();
      const { data: admin, error: adminError } = await supabase.rpc("is_admin");
      if (adminError || admin !== true) { setError(adminError?.message || "Admin access required."); setLoading(false); return; }
      const [pollResult, categoryResult] = await Promise.all([
        supabase.from("polls").select("id,question,description,country,category_id,poll_kind,status,visibility,expires_at,cover_image_url,poll_options(id,label,image_url,color,position,votes_count)").eq("id", pollId).single(),
        supabase.from("categories").select("id,name").order("name"),
      ]);
      if (cancelled) return;
      if (pollResult.error || !pollResult.data) { setError(pollResult.error?.message || "Poll not found."); setLoading(false); return; }
      const poll = pollResult.data as any;
      setQuestion(poll.question);
      setDescription(poll.description ?? "");
      setCountry(poll.country ?? "Continental");
      setCategoryId(poll.category_id ?? "");
      setKind(poll.poll_kind ?? "opinion");
      setStatus(poll.status);
      setVisibility(poll.visibility);
      setExpiresAt(poll.expires_at ? new Date(poll.expires_at).toISOString().slice(0,16) : "");
      setCoverImageUrl(poll.cover_image_url ?? null);
      setOptions((poll.poll_options ?? []).sort((a: Option,b: Option)=>a.position-b.position).map((o: Option)=>({...o})));
      setCategories((categoryResult.data ?? []) as Category[]);
      if (categoryResult.error) setError(categoryResult.error.message);
      setLoading(false);
    }
    void load();
    return () => { cancelled = true; };
  }, [pollId]);

  function updateOption(index: number, patch: Partial<Option>) {
    setOptions((current) => current.map((option, i) => i === index ? { ...option, ...patch } : option));
  }

  async function uploadPhoto(index: number, file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Please select an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Each photo must be 5 MB or smaller."); return; }
    setError("");
    const supabase = createClient();
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${pollId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("poll-images").upload(path, file, { upsert: false, contentType: file.type });
    if (uploadError) { setError(uploadError.message); return; }
    const { data } = supabase.storage.from("poll-images").getPublicUrl(path);
    updateOption(index, { image_url: data.publicUrl });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage("");
    if (question.trim().length < 8) { setError("The poll question must contain at least 8 characters."); return; }
    const validOptions = options.filter(o => o.label.trim());
    if (validOptions.length < 2) { setError("A poll needs at least two answer options."); return; }
    if (!categoryId) { setError("Select a category."); return; }
    if (coverFile && (!coverFile.type.startsWith("image/") || coverFile.size > 5 * 1024 * 1024)) { setError("Choose an image file no larger than 5 MB."); return; }
    setSaving(true);
    try {
      const supabase = createClient();
      const { data: admin, error: adminError } = await supabase.rpc("is_admin");
      if (adminError || admin !== true) throw new Error(adminError?.message || "Admin access required.");
      const keptIds = validOptions.map(o => o.id).filter(Boolean) as string[];
      const removedWithVotes = options.filter(o => o.id && !keptIds.includes(o.id) && o.votes_count > 0);
      if (removedWithVotes.length) throw new Error("An answer option with recorded votes cannot be removed. Keep it, or close the poll and retain its voting history.");

      let nextCoverImageUrl = coverImageUrl;
      if (coverFile) {
        const extension = coverFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `covers/${pollId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("poll-images").upload(path, coverFile, { upsert: false, contentType: coverFile.type });
        if (uploadError) throw uploadError;
        nextCoverImageUrl = supabase.storage.from("poll-images").getPublicUrl(path).data.publicUrl;
      }
      const { error: pollError } = await supabase.from("polls").update({
        cover_image_url: nextCoverImageUrl,
        question: question.trim(),
        description: description.trim(),
        country: country.trim() || "Continental",
        category_id: categoryId,
        poll_kind: kind,
        status,
        visibility,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq("id", pollId);
      if (pollError) throw pollError;

      for (let index = 0; index < validOptions.length; index++) {
        const option = validOptions[index];
        const payload = { label: option.label.trim(), color: option.color, image_url: option.image_url, position: index };
        if (option.id) {
          const { error: optionError } = await supabase.from("poll_options").update(payload).eq("id", option.id).eq("poll_id", pollId);
          if (optionError) throw optionError;
        } else {
          const { error: optionError } = await supabase.from("poll_options").insert({ ...payload, poll_id: pollId, votes_count: 0 });
          if (optionError) throw optionError;
        }
      }
      const removedIds = options.filter(o => o.id && !keptIds.includes(o.id)).map(o => o.id as string);
      if (removedIds.length) {
        const { error: deleteError } = await supabase.from("poll_options").delete().in("id", removedIds).eq("poll_id", pollId);
        if (deleteError) throw deleteError;
      }
      setMessage("Poll changes saved successfully. Existing vote counts were preserved.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save poll changes.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="py-12 text-center text-sm text-muted-foreground">Loading poll editor…</p>;

  return <div className="mx-auto max-w-4xl space-y-6">
    <div className="flex items-center gap-3">
      <Button asChild variant="outline" size="icon"><Link href="/admin/polls"><ArrowLeft className="h-4 w-4" /></Link></Button>
      <div><h1 className="text-2xl font-bold tracking-tight">Edit Poll</h1><p className="mt-1 text-sm text-muted-foreground">Update poll details, candidate photos and chart colours.</p></div>
    </div>
    {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
    {message && <p role="status" className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</p>}
    <form onSubmit={save} className="space-y-6">
      <Card><CardHeader><CardTitle>Poll details</CardTitle></CardHeader><CardContent className="space-y-4">
        <div className="space-y-2"><label className="text-sm font-medium">Question</label><Input required minLength={8} value={question} onChange={e=>setQuestion(e.target.value)} /></div>
        <div className="space-y-2"><label className="text-sm font-medium">Description</label><textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" /></div>
        <div className="space-y-2 rounded-lg border border-border p-4"><label className="text-sm font-medium" htmlFor="poll-cover">Featured poll image (optional)</label>{coverImageUrl && <img src={coverImageUrl} alt="Current poll cover" className="mb-2 aspect-video w-full max-w-md rounded-lg object-cover" />}<Input id="poll-cover" type="file" accept="image/*" onChange={e=>setCoverFile(e.target.files?.[0] ?? null)} /><p className="text-xs text-muted-foreground">Shown on the home page poll card and poll page. Maximum 5 MB.</p>{coverFile && <p className="text-xs text-muted-foreground">Selected: {coverFile.name}</p>}{(coverImageUrl || coverFile) && <Button type="button" size="sm" variant="ghost" onClick={()=>{setCoverImageUrl(null);setCoverFile(null);}}>Remove featured image</Button>}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><label className="text-sm font-medium">Category</label><select value={categoryId} onChange={e=>setCategoryId(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="space-y-2"><label className="text-sm font-medium">Country / Region</label><Input value={country} onChange={e=>setCountry(e.target.value)} /></div>
          <div className="space-y-2"><label className="text-sm font-medium">Poll type</label><select value={kind} onChange={e=>setKind(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="opinion">General opinion</option><option value="candidate">Candidate / multi-option</option><option value="yes_no">Yes / No</option></select></div>
          <div className="space-y-2"><label className="text-sm font-medium">Status</label><select value={status} onChange={e=>setStatus(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="draft">Draft</option><option value="active">Active</option><option value="closed">Closed</option></select></div>
          <div className="space-y-2"><label className="text-sm font-medium">Visibility</label><select value={visibility} onChange={e=>setVisibility(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="public">Public</option><option value="private">Private</option></select></div>
          <div className="space-y-2"><label className="text-sm font-medium">Closing date</label><Input type="datetime-local" value={expiresAt} onChange={e=>setExpiresAt(e.target.value)} /></div>
        </div>
      </CardContent></Card>

      <Card><CardHeader><CardTitle>Answer options, photos and colours</CardTitle><p className="text-sm text-muted-foreground">Each option's colour is used consistently in the results charts. Photos are optional.</p></CardHeader><CardContent className="space-y-4">
        {options.map((option,index)=><div key={option.id ?? `new-${index}`} className="rounded-xl border border-border p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Option {index+1} {option.votes_count > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">• {option.votes_count.toLocaleString()} votes</span>}</p>
          <Button type="button" size="sm" variant="ghost" disabled={option.votes_count > 0} onClick={()=>setOptions(current=>current.filter((_,i)=>i!==index))}><Trash2 className="mr-1 h-4 w-4"/>Remove</Button></div>
          <Input value={option.label} onChange={e=>updateOption(index,{label:e.target.value})} placeholder="Candidate or answer name"/>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="flex flex-wrap items-center gap-3"><label className="text-sm font-medium">Chart colour</label><input type="color" value={option.color || defaultColors[index % defaultColors.length]} onChange={e=>updateOption(index,{color:e.target.value})} className="h-10 w-14 cursor-pointer rounded border border-input bg-background p-1"/><span className="text-xs text-muted-foreground">{option.color}</span></div>
            <div className="flex items-center gap-3">
              {option.image_url ? <img src={option.image_url} alt={option.label || "Option photo"} className="h-14 w-14 rounded-lg object-cover"/> : <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground">No photo</div>}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted"><Upload className="h-4 w-4"/>Upload photo<input type="file" accept="image/*" className="hidden" onChange={e=>void uploadPhoto(index,e.target.files?.[0])}/></label>
              {option.image_url && <Button type="button" size="sm" variant="ghost" onClick={()=>updateOption(index,{image_url:null})}>Remove photo</Button>}
            </div>
          </div>
        </div>)}
        <Button type="button" variant="outline" onClick={()=>setOptions(current=>[...current,{label:"",color:defaultColors[current.length % defaultColors.length],image_url:null,votes_count:0,position:current.length}])}><Plus className="mr-2 h-4 w-4"/>Add answer option</Button>
      </CardContent></Card>
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={saving}>{saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/>Saving…</> : "Save Changes"}</Button><Button asChild type="button" variant="outline"><Link href="/admin/polls">Cancel</Link></Button></div>
      <p className="text-xs text-muted-foreground">Options that already have votes cannot be removed, so voting history remains intact. You can still rename them or change their photo and colour.</p>
    </form>
  </div>;
}
