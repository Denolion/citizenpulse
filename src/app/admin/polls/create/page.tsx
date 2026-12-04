"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { categories } from "@/lib/data";

export default function CreatePollPage() {
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [country, setCountry] = useState("Continental");
  const [category, setCategory] = useState(categories[0]?.name ?? "General");
  const [kind, setKind] = useState("opinion");
  const [status, setStatus] = useState("draft");
  const [expiresAt, setExpiresAt] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [message, setMessage] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const choices = options.map((item) => item.trim()).filter(Boolean);
    if (question.trim().length < 8) return setMessage("Please enter a question with at least 8 characters.");
    if (choices.length < 2) return setMessage("Add at least two answer options.");
    const record = { id: `local-${Date.now()}`, question: question.trim(), description: description.trim(), country, category, poll_kind: kind, status, expires_at: expiresAt || null, options: choices, created_at: new Date().toISOString(), demo: true };
    try {
      const existing = JSON.parse(localStorage.getItem("citizenpulse_admin_polls") || "[]");
      localStorage.setItem("citizenpulse_admin_polls", JSON.stringify([record, ...existing]));
      setMessage("Poll saved in this browser's draft workspace. Connect the database to publish it across devices.");
      setQuestion(""); setDescription(""); setOptions(["", ""]);
    } catch { setMessage("Could not save this poll in the browser. Check available storage and try again."); }
  }

  return <div className="mx-auto max-w-3xl space-y-6">
    <div className="flex items-center gap-3"><Button asChild variant="outline" size="icon"><Link href="/admin/polls"><ArrowLeft className="h-4 w-4" /></Link></Button><div><h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Create Poll</h1><p className="mt-1 text-sm text-muted-foreground">Create a new question for the CitizenPulse community.</p></div></div>
    <Card><CardHeader><CardTitle className="text-lg">Poll details</CardTitle></CardHeader><CardContent><form onSubmit={submit} className="space-y-5">
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="question">Poll question *</label><Input id="question" required minLength={8} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="What would you like to ask?" /></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="description">Description</label><textarea id="description" value={description} onChange={e=>setDescription(e.target.value)} rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="Add context or instructions for voters (optional)" /></div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><label className="text-sm font-medium">Category</label><select value={category} onChange={e=>setCategory(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{categories.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</select></div><div className="space-y-2"><label className="text-sm font-medium">Country / Region</label><Input value={country} onChange={e=>setCountry(e.target.value)} placeholder="e.g. Kenya or Continental" /></div></div>
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><label className="text-sm font-medium">Poll type</label><select value={kind} onChange={e=>setKind(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="opinion">General opinion</option><option value="candidate">Candidate / multi-option</option><option value="yes_no">Yes / No</option></select></div><div className="space-y-2"><label className="text-sm font-medium">Initial status</label><select value={status} onChange={e=>setStatus(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="draft">Save as draft</option><option value="active">Active</option></select></div></div>
      <div className="space-y-3"><div><h2 className="text-sm font-semibold">Answer options *</h2><p className="text-xs text-muted-foreground">Provide at least two choices.</p></div>{options.map((option,index)=><div key={index} className="flex gap-2"><Input aria-label={`Option ${index+1}`} value={option} onChange={e=>setOptions(old=>old.map((v,i)=>i===index?e.target.value:v))} placeholder={`Option ${index+1}`} /><Button type="button" variant="ghost" size="icon" disabled={options.length<=2} onClick={()=>setOptions(old=>old.filter((_,i)=>i!==index))} aria-label="Remove option"><Trash2 className="h-4 w-4" /></Button></div>)}<Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={()=>setOptions(old=>[...old,""])}><Plus className="h-4 w-4"/>Add option</Button></div>
      <div className="space-y-2"><label className="text-sm font-medium" htmlFor="expires">Closing date (optional)</label><Input id="expires" type="datetime-local" value={expiresAt} onChange={e=>setExpiresAt(e.target.value)} min={new Date().toISOString().slice(0,16)} /></div>
      {message && <p role="status" className="rounded-md bg-muted p-3 text-sm text-foreground">{message}</p>}
      <div className="flex flex-wrap gap-3"><Button type="submit">Save Poll</Button><Button asChild type="button" variant="outline"><Link href="/admin/polls">Cancel</Link></Button></div>
    </form></CardContent></Card>
    <p className="text-xs text-muted-foreground">Frontend preview: this form currently saves locally in this browser only. It does not write to Supabase or publish polls for other visitors.</p>
  </div>;
}
