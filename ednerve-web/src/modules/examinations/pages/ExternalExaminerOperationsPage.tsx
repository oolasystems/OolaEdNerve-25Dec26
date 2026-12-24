import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import apiClient from "../../../shared/lib/api-client";
import { Button, Select } from "../../../shared/ui";
type Report = {
  summary: Record<string, number>;
  appointment_status: Array<{ status: string; total: number }>;
  form_status: Array<{ status: string; total: number }>;
  claim_status: Array<{ status: string; total: number; amount: number }>;
};
type Submission = { id: number; assignment_id: number; template_name: string; examiner_name: string; status: string; submitted_at: string | null; payload: Record<string, unknown> };
type Rate = { id: number; assessment_type: string; honorarium_rate: number | string; ta_rate: number | string; da_rate: number | string; effective_from: string; effective_to: string | null };
const btn = "rounded-md border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--muted)]";
const field = "w-full rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm";
const escapeHtml = (value: unknown) => { const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }; return String(value ?? "—").replace(/[&<>"']/g, (c) => entities[c]); };

export default function ExternalExaminerOperationsPage() {
  const qc = useQueryClient();
  const report = useQuery({ queryKey: ["external-examiner-operations-report"], queryFn: async () => (await apiClient.get<Report>("/external-examiner-operations-report")).data });
  const submissions = useQuery({ queryKey: ["external-examiner-form-submissions"], queryFn: async () => (await apiClient.get<{ submissions: Submission[] }>("/external-examiner-form-submissions")).data.submissions });
  const rates = useQuery({ queryKey: ["external-examiner-rate-settings"], queryFn: async () => (await apiClient.get<{ rates: Rate[] }>("/external-examiner-rate-settings")).data.rates });
  const [auditAssignment, setAuditAssignment] = useState<number | null>(null);
  const audit = useQuery({ queryKey: ["external-examiner-audit", auditAssignment], enabled: auditAssignment !== null, queryFn: async () => (await apiClient.get<{ events: Array<{ id: number; event: string; actor_name: string | null; created_at: string; details: Record<string, unknown> }> }>(`/external-examiner-assignments/${auditAssignment}/audit-trail`)).data.events });
  const [rate, setRate] = useState({ assessment_type: "practical", honorarium_rate: "0", ta_rate: "0", da_rate: "0", effective_from: new Date().toISOString().slice(0, 10), effective_to: "" });
  const saveRate = useMutation({ mutationFn: () => apiClient.post("/external-examiner-rate-settings", { ...rate, effective_to: rate.effective_to || null }), onSuccess: async () => { toast.success("Institution rate saved as a new effective-dated record."); await qc.invalidateQueries({ queryKey: ["external-examiner-rate-settings"] }); }, onError: () => toast.error("Unable to save the rate. Check permissions and values.") });
  const signoff = useMutation({ mutationFn: (v: { assignmentId: number; submissionId: number; signoff_type: string }) => apiClient.post(`/external-examiner-assignments/${v.assignmentId}/signoff`, { signoff_type: v.signoff_type, submission_id: v.submissionId }), onSuccess: () => toast.success("Institution sign-off recorded."), onError: () => toast.error("Unable to record sign-off. Confirm the assignment and permission.") });
  const printRecord = async (id: number) => {
    try {
      const { data } = await apiClient.get<{ record: { institution_name: string; institution_logo_url: string | null; template_name: string; examiner_name: string; examination_title: string; scheduled_date: string; payload: Record<string, unknown>; signoffs: Array<{ signatory_type: string; signed_at: string; note?: string }> } }>(`/external-examiner-submissions/${id}/print-record`);
      const r = data.record;
      const rows = Object.entries(r.payload || {}).map(([key, value]) => `<tr><th>${escapeHtml(key.replaceAll("_", " "))}</th><td>${escapeHtml(value)}</td></tr>`).join("");
      const signers = (r.signoffs || []).map((s) => `<p>${escapeHtml(s.signatory_type)}: ${escapeHtml(s.signed_at)} ${escapeHtml(s.note || "")}</p>`).join("");
      const w = window.open("", "_blank", "width=900,height=700");
      if (!w) { toast.error("Allow pop-ups to print this record."); return; }
      w.document.write(`<!doctype html><html><head><title>${escapeHtml(r.template_name)}</title><style>body{font:14px Arial,sans-serif;color:#172033;margin:36px}.brand{display:flex;align-items:center;gap:16px;border-bottom:2px solid #172033;padding-bottom:14px;margin-bottom:20px}.brand img{max-height:64px;max-width:120px;object-fit:contain}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border:1px solid #999;padding:9px;text-align:left}th{width:32%;text-transform:capitalize;background:#f2f4f7}@media print{button{display:none}}</style></head><body><header class="brand">${r.institution_logo_url ? `<img src="${escapeHtml(r.institution_logo_url)}" alt="Institution logo">` : ""}<strong>${escapeHtml(r.institution_name)}</strong></header><h1>${escapeHtml(r.template_name)}</h1><p><b>Examination:</b> ${escapeHtml(r.examination_title)}<br><b>Examiner:</b> ${escapeHtml(r.examiner_name)}<br><b>Date:</b> ${escapeHtml(r.scheduled_date)}</p><table>${rows}</table><h2>Sign-offs</h2>${signers || "<p>Sign-off details not recorded.</p>"}<button onclick="window.print()">Print / Save as PDF</button></body></html>`);
      w.document.close();
    } catch { toast.error("Only verified submissions can be printed."); }
  };
  const summary = report.data?.summary;
  return <main className="examiner-page">
    <section className="examiner-panel">
      <div className="examiner-section-heading"><h2>External Examiner Operations</h2><p>Institution-scoped workload, examination completion, form verification and claim status.</p></div>
      {report.isLoading ? <p>Loading operational summary…</p> : report.isError ? <p role="alert">Unable to load operational report.</p> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[["Active examiners", summary?.examiners], ["Appointments", summary?.appointments_total], ["Pending appointments", summary?.appointments_pending], ["Completed examinations", summary?.appointments_completed], ["Forms awaiting review", summary?.forms_pending_review], ["Forms returned", summary?.forms_returned], ["Claims with Finance", summary?.claims_pending_finance], ["Paid claims (₹)", summary?.claims_paid_amount]].map(([label, value]) => <div key={String(label)} className="rounded-md border border-[var(--border)] p-3"><div className="text-sm text-[var(--muted-foreground)]">{label}</div><strong className="text-xl">{Number(value ?? 0).toLocaleString("en-IN")}</strong></div>)}
      </div>}
    </section>
    <section className="examiner-panel"><div className="examiner-section-heading"><h2>Verified examination records</h2><p>Print a verified submission or record the institution-side sign-off.</p></div>
      {submissions.isLoading ? <p>Loading records…</p> : submissions.isError ? <p role="alert">Unable to load records.</p> : <div className="examiner-table-wrap"><table className="examiner-table"><thead><tr><th>Form</th><th>Examiner</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead><tbody>{(submissions.data ?? []).map((s) => <tr key={s.id}><td>{s.template_name}</td><td>{s.examiner_name || "—"}</td><td>{s.submitted_at ? new Date(s.submitted_at).toLocaleString("en-IN") : "—"}</td><td>{s.status}</td><td><div className="examiner-actions">{s.status === "verified" && <><Button className={btn} onClick={() => printRecord(s.id)} variant="outline">Print / PDF</Button><Button className={btn} disabled={signoff.isPending} onClick={() => signoff.mutate({ assignmentId: s.assignment_id, submissionId: s.id, signoff_type: "final_record" })} variant="outline">Institution sign-off</Button></>}<Button className={btn} onClick={() => setAuditAssignment(s.assignment_id)} variant="outline">Audit history</Button></div></td></tr>)}{!submissions.data?.length && <tr><td colSpan={5}>No submissions available.</td></tr>}</tbody></table></div>}
    </section>
    {auditAssignment !== null && <section className="examiner-panel"><div className="examiner-section-heading"><h2>Appointment audit history</h2><Button className={btn} onClick={() => setAuditAssignment(null)} variant="outline">Close history</Button></div>{audit.isLoading ? <p>Loading audit history…</p> : audit.isError ? <p role="alert">Unable to load audit history.</p> : <div className="examiner-table-wrap"><table className="examiner-table"><thead><tr><th>Time</th><th>Event</th><th>Actor</th><th>Details</th></tr></thead><tbody>{(audit.data ?? []).map((event) => <tr key={event.id}><td>{new Date(event.created_at).toLocaleString("en-IN")}</td><td>{event.event.replaceAll("_", " ")}</td><td>{event.actor_name || "System / unavailable"}</td><td>{JSON.stringify(event.details)}</td></tr>)}{!audit.data?.length && <tr><td colSpan={4}>No audit events recorded.</td></tr>}</tbody></table></div>}</section>}
    <section className="examiner-panel"><div className="examiner-section-heading"><h2>Institutional remuneration rates</h2><p>Configure effective-dated rates. These are institution-specific and are not universal defaults.</p></div>
      <div className="grid gap-3 md:grid-cols-3"><label>Assessment type<Select className={field} value={rate.assessment_type} onChange={(e) => setRate({ ...rate, assessment_type: e.target.value })}>{["practical", "project", "viva", "dissertation", "theory", "other"].map((v) => <option key={v}>{v}</option>)}</Select></label><label>Honorarium rate (₹)<input className={field} type="number" min="0" step="0.01" value={rate.honorarium_rate} onChange={(e) => setRate({ ...rate, honorarium_rate: e.target.value })}/></label><label>TA rate (₹)<input className={field} type="number" min="0" step="0.01" value={rate.ta_rate} onChange={(e) => setRate({ ...rate, ta_rate: e.target.value })}/></label><label>DA rate (₹)<input className={field} type="number" min="0" step="0.01" value={rate.da_rate} onChange={(e) => setRate({ ...rate, da_rate: e.target.value })}/></label><label>Effective from<input className={field} type="date" value={rate.effective_from} onChange={(e) => setRate({ ...rate, effective_from: e.target.value })}/></label><label>Effective to (optional)<input className={field} type="date" value={rate.effective_to} onChange={(e) => setRate({ ...rate, effective_to: e.target.value })}/></label></div><Button className={btn} disabled={saveRate.isPending} onClick={() => saveRate.mutate()} variant="outline">Save rate version</Button>
      <div className="examiner-table-wrap"><table className="examiner-table"><thead><tr><th>Assessment</th><th>Honorarium</th><th>TA</th><th>DA</th><th>Effective period</th></tr></thead><tbody>{(rates.data ?? []).map((r) => <tr key={r.id}><td>{r.assessment_type}</td><td>₹{Number(r.honorarium_rate).toFixed(2)}</td><td>₹{Number(r.ta_rate).toFixed(2)}</td><td>₹{Number(r.da_rate).toFixed(2)}</td><td>{r.effective_from} – {r.effective_to || "Open"}</td></tr>)}{!rates.data?.length && <tr><td colSpan={5}>No institution rates configured.</td></tr>}</tbody></table></div>
    </section>
  </main>;
}
