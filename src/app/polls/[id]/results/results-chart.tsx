"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PollOptionData } from "@/lib/polls";

export function PollResultsChart({ options }: { options: PollOptionData[] }) {
  const [style, setStyle] = useState<"pie" | "bar">("pie");
  const data = options.map(option => ({ name: option.label, votes: option.votes_count, color: option.color || "#10b981" }));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Vote distribution</h3>
        <div className="inline-flex rounded-lg border p-1">
          <button type="button" onClick={()=>setStyle("pie")} aria-pressed={style==="pie"} className={`rounded-md px-3 py-1.5 text-xs font-medium ${style==="pie" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>Pie chart</button>
          <button type="button" onClick={()=>setStyle("bar")} aria-pressed={style==="bar"} className={`rounded-md px-3 py-1.5 text-xs font-medium ${style==="bar" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>Bar chart</button>
        </div>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {style === "pie" ? (
            <PieChart>
              <Pie data={data} dataKey="votes" nameKey="name" cx="50%" cy="50%" outerRadius={105} label={({name, percent}) => `${name}: ${((percent ?? 0)*100).toFixed(0)}%`}>
                {data.map((entry,index)=><Cell key={`slice-${index}`} fill={entry.color}/>)}
              </Pie>
              <Tooltip formatter={(value) => [`${Number(value ?? 0).toLocaleString()} votes`, "Votes"]}/>
            </PieChart>
          ) : (
            <BarChart data={data} layout="vertical" margin={{top:8,right:24,bottom:8,left:16}}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false}/>
              <XAxis type="number" allowDecimals={false}/>
              <YAxis type="category" dataKey="name" width={110} tick={{fontSize:12}}/>
              <Tooltip formatter={(value) => [`${Number(value ?? 0).toLocaleString()} votes`, "Votes"]}/>
              <Bar dataKey="votes" radius={[0,6,6,0]}>
                {data.map((entry,index)=><Cell key={`bar-${index}`} fill={entry.color}/>)}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {data.map((entry,index)=><span key={index} className="inline-flex items-center gap-2 text-xs text-muted-foreground"><span className="h-2.5 w-2.5 rounded-sm" style={{backgroundColor:entry.color}}/>{entry.name}</span>)}
      </div>
    </div>
  );
}
