import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import apiClient from "../../../shared/lib/api-client";
import type { ExaminerAssignment } from "../../../shared/types/external-examiner";

const field = "w-full rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm";
const button = "rounded-md border border-[var(--border)] px-3 py-2 text-sm";
type Workspace = { assignments: ExaminerAssignment[] };
export default function ExternalExaminerRequestsPage() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<number,string>>({});
  const [alternatives, setAlternatives] = useState<Record<number,{date:string;start:string;end:string}>>({});
  const query = useQuery({ queryKey:["external-examiner-workspace"], queryFn: async () => (await apiClient.get<Workspace>("/external-examiner-workspace")).data });
  const respond = useMutation({ mutationFn: async (v:{id:number;response:"accepted"|"declined"|"alternate_proposed"}) => { const alt=alternatives[v.id]; return (await apiClient.post(`/external-examiner-assignments/${v.id}/respond`, {response:v.response,note:notes[v.id]||undefined, ...(v.response==="alternate_proposed"?{proposed_date:alt?.date,proposed_start_time:alt?.start,proposed_end_time:alt?.end}:{})})).data; }, onSuccess: async()=>{toast.success("Your response has been recorded"); await qc.invalidateQueries({queryKey:["external-examiner-workspace"]});}, onError:()=>toast.error("Unable to submit your response. Check the required details and try again.") });
  const rows=query.data?.assignments??[];
  return <div className="external-portal external-portal-page">
    <header className="external-portal-page-heading"><h1>My Examination Requests</h1><p>Review invitations, respond to proposed appointments and track confirmed engagements.</p></header>
    {query.isLoading?<p>Loading appointment requests…</p>:query.isError?<p role="alert">Unable to load your appointment requests.</p>:rows.length===0?<section className="external-portal-panel"><p>No examination appointments are currently assigned to you.</p></section>:<div className="space-y-4">{rows.map(a=><section className="external-portal-panel space-y-3" key={a.id}>
      <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{a.title}</h2><p className="text-sm text-[var(--muted-foreground)]">{a.assessment_type} · {a.programme||"Programme not specified"} · {a.department||"Department not specified"}</p></div><span className="rounded border px-2 py-1 text-xs capitalize">{a.status.replaceAll("_"," ")}</span></div>
      <div className="grid gap-2 text-sm md:grid-cols-2"><p><strong>Date:</strong> {a.scheduled_date||"To be scheduled"}</p><p><strong>Time:</strong> {a.start_time||"—"} – {a.end_time||"—"}</p><p><strong>Venue:</strong> {a.venue||"To be confirmed"}</p><p><strong>Candidates:</strong> {a.candidate_count}</p></div>
      {a.status==="invited"&&<div className="space-y-2 border-t border-[var(--border)] pt-3"><label className="block text-sm">Response note (required for decline or alternate slot)<textarea className={field} rows={2} value={notes[a.id]||""} onChange={e=>setNotes({...notes,[a.id]:e.target.value})}/></label><div className="grid gap-2 md:grid-cols-3"><input className={field} type="date" aria-label="Alternative date" value={alternatives[a.id]?.date||""} onChange={e=>setAlternatives({...alternatives,[a.id]:{date:e.target.value,start:alternatives[a.id]?.start||"",end:alternatives[a.id]?.end||""}})}/><input className={field} type="time" aria-label="Alternative start time" value={alternatives[a.id]?.start||""} onChange={e=>setAlternatives({...alternatives,[a.id]:{date:alternatives[a.id]?.date||"",start:e.target.value,end:alternatives[a.id]?.end||""}})}/><input className={field} type="time" aria-label="Alternative end time" value={alternatives[a.id]?.end||""} onChange={e=>setAlternatives({...alternatives,[a.id]:{date:alternatives[a.id]?.date||"",start:alternatives[a.id]?.start||"",end:e.target.value}})}/></div><div className="flex flex-wrap gap-2"><button className={button} disabled={respond.isPending} onClick={()=>respond.mutate({id:a.id,response:"accepted"})}>Accept</button><button className={button} disabled={respond.isPending||!(notes[a.id]||"").trim()} onClick={()=>respond.mutate({id:a.id,response:"declined"})}>Decline</button><button className={button} disabled={respond.isPending||!(notes[a.id]||"").trim()||!alternatives[a.id]?.date||!alternatives[a.id]?.start||!alternatives[a.id]?.end} onClick={()=>respond.mutate({id:a.id,response:"alternate_proposed"})}>Propose alternative slot</button></div></div>}
      {a.status==="alternate_proposed"&&<p className="text-sm">Alternative proposed: {a.proposed_date||"—"} {a.proposed_start_time||""}–{a.proposed_end_time||""}. Awaiting the Examination Officer’s decision.</p>}
      {a.response_note&&a.status!=="invited"&&<p className="text-sm text-[var(--muted-foreground)]">Your response: {a.response_note}</p>}
    </section>)}</div>}
  </div>;
}
