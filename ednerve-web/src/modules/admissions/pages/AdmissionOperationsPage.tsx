import { OolaAlert, OolaBadge, OolaFormField, OolaInput } from "../../../components";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import apiClient from "../../../shared/lib/api-client";
import { Button, Spinner } from "../../../shared/ui";
type Intake = { id: number; name: string; seat_capacity: number };
type Policy = {
  reservation_rules: Array<{ category: string; seats: number }>;
  merit_tie_breakers: string[];
  fee_policy: { application_fee_required?: boolean; application_fee?: number; seat_acceptance_fee?: number; currency?: string; notes?: string };
};
const defaultPolicy: Policy = {
  reservation_rules: [],
  merit_tie_breakers: ["higher_entrance_percentile", "higher_academic_percentage", "higher_english_percentage", "earlier_submission"],
  fee_policy: { application_fee_required: true, application_fee: 0, seat_acceptance_fee: 0, currency: "INR" },
};
export default function AdmissionOperationsPage() {
  const qc = useQueryClient();
  const [intakeId, setIntakeId] = useState<number | null>(null);
  const [policyDraft, setPolicyDraft] = useState<{ intakeId: number; policy: Policy } | null>(null);
  const [roundName, setRoundName] = useState("Counselling Round 1");
  const [roundNo, setRoundNo] = useState("1");
  const [csv, setCsv] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ rows: number; errors: string[]; valid: boolean } | null>(null);
  const intakesQuery = useQuery({
    queryKey: ["admissions", "operations", "intakes"],
    queryFn: async () => (await apiClient.get("/admissions/intakes")).data as { intakes: Intake[] },
  });
  const intakes = intakesQuery.data?.intakes ?? [];
  const selectedId = intakeId ?? intakes[0]?.id ?? null;
  const policyQuery = useQuery({
    queryKey: ["admissions", "operations", "policy", selectedId],
    enabled: !!selectedId,
    queryFn: async () => (await apiClient.get(`/admissions/intakes/${selectedId}/policy`)).data as { policy: Policy },
  });
  const policy = policyDraft?.intakeId === selectedId
    ? policyDraft.policy
    : policyQuery.data?.policy ?? defaultPolicy;
  const setPolicy = (update: Policy | ((current: Policy) => Policy)) => {
    if (!selectedId) return;
    setPolicyDraft(current => {
      const currentPolicy = current?.intakeId === selectedId
        ? current.policy
        : policyQuery.data?.policy ?? defaultPolicy;
      return {
        intakeId: selectedId,
        policy: typeof update === "function" ? update(currentPolicy) : update,
      };
    });
  };
  const roundsQuery = useQuery({
    queryKey: ["admissions", "operations", "rounds", selectedId],
    enabled: !!selectedId,
    queryFn: async () => (await apiClient.get(`/admissions/intakes/${selectedId}/counselling-rounds`)).data as { rounds: Array<{ id: number; name: string; round_number: number; status: string }> },
  });
  const savePolicy = useMutation({
    mutationFn: () => apiClient.put(`/admissions/intakes/${selectedId}/policy`, policy),
    onSuccess: async () => { toast.success("Admission policy saved."); await qc.invalidateQueries({ queryKey: ["admissions", "operations"] }); },
    onError: () => toast.error("Unable to save admission policy."),
  });
  const createRound = useMutation({
    mutationFn: () => apiClient.post(`/admissions/intakes/${selectedId}/counselling-rounds`, { name: roundName, round_number: Number(roundNo) }),
    onSuccess: async () => { toast.success("Counselling round created."); await qc.invalidateQueries({ queryKey: ["admissions", "operations", "rounds", selectedId] }); },
    onError: () => toast.error("Unable to create counselling round."),
  });
  const allocate = useMutation({
    mutationFn: (id: number) => apiClient.post(`/admissions/counselling-rounds/${id}/allocate`),
    onSuccess: async (r) => { toast.success(r.data.message); await qc.invalidateQueries({ queryKey: ["admissions", "operations", "rounds", selectedId] }); },
    onError: () => toast.error("Allocation failed. Check approved merit list and seat rules."),
  });
  async function downloadTemplate() {
    try {
      const response = await apiClient.get("/admissions/applications/import-template", { responseType: "blob" });
      const url = URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a"); link.href = url; link.download = "admission-applications-template.csv"; link.click();
      URL.revokeObjectURL(url);
    } catch { toast.error("Unable to download CSV template."); }
  }
  async function upload(commit: boolean) {
    if (!csv || !selectedId) return;
    const data = new FormData(); data.append("file", csv); data.append("commit", String(commit));
    try {
      const response = await apiClient.post(`/admissions/intakes/${selectedId}/applications/import-csv`, data);
      if (commit) { toast.success(`Imported ${response.data.imported} applications.`); setPreview(null); setCsv(null); }
      else setPreview(response.data);
    } catch (error: unknown) {
      const responseData = typeof error === "object" && error !== null && "response" in error
        ? (error as { response?: { data?: { errors?: unknown; message?: unknown } } }).response?.data
        : undefined;
      const errors = responseData?.errors;
      const message = typeof responseData?.message === "string"
        ? responseData.message
        : "CSV validation failed.";
      setPreview({ rows: 0, valid: false, errors: Array.isArray(errors)
        ? errors.filter((item): item is string => typeof item === "string")
        : [message] });
    }
  }
  if (intakesQuery.isLoading) return <div className="dashboard-state"><Spinner size={22}/><p>Loading admission operations...</p></div>;
  if (intakesQuery.isError) return <OolaAlert role="alert" variant="error">Unable to load admission intakes.</OolaAlert>;
  return <div className="admissions-eligibility">
    <div className="admissions-overview-toolbar"><div><h2>Admission Operations &amp; Policies</h2><p>Configure intake reservation, merit tie-breakers, fee policy, counselling and bulk application import.</p></div></div>
    {!intakes.length ? <OolaAlert role="alert" variant="info">Create an admission intake first.</OolaAlert> : <>
      <div className="admissions-eligibility-intake"><label htmlFor="ops-intake">Admission intake</label><select id="ops-intake" value={selectedId ?? ""} onChange={e => setIntakeId(Number(e.target.value))}>{intakes.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></div>
      <section className="admissions-eligibility-panel">
        <div className="admissions-eligibility-heading"><div><h3>Reservation and merit policy</h3><p>Seat reservations are configured per intake; total reserved seats cannot exceed capacity.</p></div><OolaBadge variant="info">Capacity: {intakes.find(i=>i.id===selectedId)?.seat_capacity ?? 0}</OolaBadge></div>
        <div className="admissions-eligibility-form">{policy.reservation_rules.map((rule,index)=><div key={index} className="admissions-eligibility-form"><OolaFormField label="Category" htmlFor={`reservation-category-${index}`}><OolaInput value={rule.category} onChange={e=>setPolicy(p=>({...p,reservation_rules:p.reservation_rules.map((r,i)=>i===index?{...r,category:e.target.value}:r)}))}/></OolaFormField><OolaFormField label="Reserved seats" htmlFor={`reservation-seats-${index}`}><OolaInput type="number" min="0" value={rule.seats} onChange={e=>setPolicy(p=>({...p,reservation_rules:p.reservation_rules.map((r,i)=>i===index?{...r,seats:Number(e.target.value)}:r)}))}/></OolaFormField><Button variant="secondary" onClick={()=>setPolicy(p=>({...p,reservation_rules:p.reservation_rules.filter((_,i)=>i!==index)}))}>Remove</Button></div>)}</div>
        <Button variant="secondary" onClick={()=>setPolicy(p=>({...p,reservation_rules:[...p.reservation_rules,{category:"",seats:0}]}))}>Add reservation category</Button>
        <div className="admissions-eligibility-form"><OolaFormField label="Tie-break priority (comma-separated codes)" htmlFor="merit-tie-breakers"><OolaInput value={policy.merit_tie_breakers.join(",")} onChange={e=>setPolicy(p=>({...p,merit_tie_breakers:e.target.value.split(",").map(x=>x.trim()).filter(Boolean)}))}/></OolaFormField></div>
        <p>Supported: higher_entrance_percentile, higher_academic_percentage, higher_english_percentage, earlier_submission, application_number.</p>
        <div className="admissions-eligibility-form">
          <OolaFormField label="Application fee required" htmlFor="application-fee-required"><select value={String(policy.fee_policy.application_fee_required ?? true)} onChange={e=>setPolicy(p=>({...p,fee_policy:{...p.fee_policy,application_fee_required:e.target.value==="true"}}))}><option value="true">Yes</option><option value="false">No</option></select></OolaFormField>
          <OolaFormField label="Application fee" htmlFor="application-fee"><OolaInput type="number" min="0" value={policy.fee_policy.application_fee ?? 0} onChange={e=>setPolicy(p=>({...p,fee_policy:{...p.fee_policy,application_fee:Number(e.target.value)}}))}/></OolaFormField>
          <OolaFormField label="Seat acceptance fee" htmlFor="seat-acceptance-fee"><OolaInput type="number" min="0" value={policy.fee_policy.seat_acceptance_fee ?? 0} onChange={e=>setPolicy(p=>({...p,fee_policy:{...p.fee_policy,seat_acceptance_fee:Number(e.target.value)}}))}/></OolaFormField>
          <OolaFormField label="Currency" htmlFor="fee-currency"><OolaInput value="INR" disabled /></OolaFormField>
        </div>
        <Button onClick={()=>savePolicy.mutate()} disabled={savePolicy.isPending}>Save admission policy</Button>
      </section>
      <section className="admissions-eligibility-panel">
        <h3>Counselling rounds, offers and waitlist</h3><p>Allocation uses the latest approved merit list, intake capacity and category seat rules. Applicants respond to issued offers in their applicant portal.</p>
        <div className="admissions-eligibility-form"><OolaFormField label="Round name" htmlFor="counselling-round-name"><OolaInput value={roundName} onChange={e=>setRoundName(e.target.value)}/></OolaFormField><OolaFormField label="Round number" htmlFor="counselling-round-number"><OolaInput type="number" min="1" value={roundNo} onChange={e=>setRoundNo(e.target.value)}/></OolaFormField></div>
        <Button onClick={()=>createRound.mutate()} disabled={createRound.isPending}>Create counselling round</Button>
        {(roundsQuery.data?.rounds ?? []).map(round=><div key={round.id} className="admissions-eligibility-heading"><div><strong>{round.name}</strong><p>Round {round.round_number} · {round.status}</p></div><Button variant="secondary" onClick={()=>allocate.mutate(round.id)} disabled={allocate.isPending || round.status==="allocated"}>Allocate seats and issue offers</Button></div>)}
      </section>
      <section className="admissions-eligibility-panel">
        <h3>Bulk application CSV import</h3><p>Required columns: first_name, last_name, email, phone, dob, category. Preview validates all rows before any records are committed. Maximum 5,000 rows.</p>
        <Button variant="secondary" onClick={()=>void downloadTemplate()}>Download CSV template</Button><input type="file" accept=".csv,text/csv" onChange={e=>{setCsv(e.target.files?.[0]??null);setPreview(null);}}/>
        <div className="admissions-eligibility-actions"><Button variant="secondary" disabled={!csv} onClick={()=>void upload(false)}>Validate and preview</Button><Button disabled={!csv || !preview?.valid} onClick={()=>void upload(true)}>Import validated rows</Button></div>
        {preview && <OolaAlert role="alert" variant={preview.valid?"success":"error"}>{preview.valid?`${preview.rows} rows validated. No records have been created yet.`:preview.errors.join(" ")}</OolaAlert>}
      </section>
    </>}
  </div>;
}
