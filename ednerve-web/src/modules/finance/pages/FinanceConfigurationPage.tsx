import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { financeService } from "../../../shared/services/finance-service";
import { academicService } from "../../../shared/services/academic-service";
import { examSetupService } from "../../../shared/services/examination-setup-service";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { Button, FormField, Input, Spinner } from "../../../shared/ui";
import "../finance.css";

type Tab = "heads" | "exam" | "concessions";
const FinanceConfigurationPage = () => {
  const [tab,setTab] = useState<Tab>("heads");
  const [error,setError] = useState("");
  const qc=useQueryClient();
  const headsQ=useQuery({queryKey:["finance","fee-heads"],queryFn:()=>financeService.getFeeHeads()});
  const examQ=useQuery({queryKey:["finance","exam-fees"],queryFn:()=>financeService.getExamFees()});
  const concessionQ=useQuery({queryKey:["finance","concession-rules"],queryFn:()=>financeService.getConcessionRules()});
  const programmesQ=useQuery({queryKey:["academic","programmes"],queryFn:()=>academicService.getProgrammes()});
  const sessionsQ=useQuery({queryKey:["academic","sessions"],queryFn:()=>academicService.getSessions()});
  const kindsQ=useQuery({queryKey:["examinations","kinds"],queryFn:()=>examSetupService.listKinds()});
  const [head,setHead]=useState({code:"",name:"",description:""});
  const [exam,setExam]=useState({fee_head_id:"",programme_id:"",academic_session_id:"",exam_kind_id:"",attempt_type:"regular" as "regular"|"backlog"|"supplementary"|"revaluation",amount:"",notes:""});
  const [rule,setRule]=useState({code:"",name:"",calculation_type:"percentage" as "percentage"|"fixed",value:"",maximum_amount:"",fee_head_id:"",programme_id:"",eligibility_notes:""});
  const save=async(action:()=>Promise<unknown>,label:string)=>{setError("");try{await action();await qc.invalidateQueries({queryKey:["finance"]});toast.success(label); }catch(e){setError(getApiErrorMessage(e,"Unable to save configuration."));}};
  if(headsQ.isLoading||examQ.isLoading||concessionQ.isLoading)return <div className="dashboard-state"><Spinner size={22}/><p>Loading finance configuration...</p></div>;
  const heads=headsQ.data?.fee_heads??[];
  return <div className="finance-page">
    <div className="institution-admin-panel finance-panel-spaced">
      <h2>Institution Fee Configuration</h2>
      <p className="finance-muted">Each institution manages its own fee catalogue, programme charges, examination fees and concession rules. Changes apply only to this institution.</p>
      <div className="institution-directory-toolbar" role="tablist" aria-label="Fee configuration sections">
        <Button variant={tab==="heads"?"primary":"secondary"} onClick={()=>setTab("heads")}>Fee Heads</Button>
        <Button variant={tab==="exam"?"primary":"secondary"} onClick={()=>setTab("exam")}>Examination Fees</Button>
        <Button variant={tab==="concessions"?"primary":"secondary"} onClick={()=>setTab("concessions")}>Concessions & Scholarships</Button>
      </div>
      {error&&<div className="institution-form-alert" role="alert">{error}</div>}
    </div>
    {tab==="heads"&&<>
      <div className="institution-admin-panel">
        <h3>Create Fee Head</h3><div className="institution-form-grid">
          <FormField label="Code" required htmlFor="head-code"><Input value={head.code} onChange={e=>setHead(v=>({...v,code:e.target.value.toUpperCase()}))} placeholder="HOSTEL"/></FormField>
          <FormField label="Fee head name" required htmlFor="head-name"><Input value={head.name} onChange={e=>setHead(v=>({...v,name:e.target.value}))} placeholder="Hostel Fee"/></FormField>
          <FormField label="Description" htmlFor="head-description"><Input value={head.description} onChange={e=>setHead(v=>({...v,description:e.target.value}))} placeholder="Optional description"/></FormField>
        </div><Button onClick={()=>save(()=>financeService.createFeeHead(head),"Fee head created.") } disabled={!head.code.trim()||!head.name.trim()}>Add Fee Head</Button>
      </div>
      <div className="institution-admin-panel"><h3>Institution Fee Heads</h3><div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Code</th><th>Name</th><th>Description</th><th>Status</th><th>Action</th></tr></thead><tbody>{heads.map(h=><tr key={h.id}><td>{h.code}</td><td><strong>{h.name}</strong></td><td>{h.description||"—"}</td><td>{h.status}</td><td><Button size="sm" variant="secondary" onClick={()=>save(()=>financeService.updateFeeHead(h.id,{status:h.status==="active"?"inactive":"active"}),"Fee head status updated.")}>{h.status==="active"?"Deactivate":"Activate"}</Button></td></tr>)}</tbody></table></div></div>
    </>}
    {tab==="exam"&&<>
      <div className="institution-admin-panel"><h3>Configure Examination Fee</h3><p className="finance-muted">Define charges by programme, academic session, examination type and attempt category. Leave programme/session blank to make the rule institution-wide.</p><div className="institution-form-grid">
        <FormField label="Fee head" required htmlFor="exam-fee-head"><select className="filter-select" value={exam.fee_head_id} onChange={e=>setExam(v=>({...v,fee_head_id:e.target.value}))}><option value="">Select fee head</option>{heads.map(h=><option key={h.id} value={h.id}>{h.code} — {h.name}</option>)}</select></FormField>
        <FormField label="Programme" htmlFor="exam-programme"><select className="filter-select" value={exam.programme_id} onChange={e=>setExam(v=>({...v,programme_id:e.target.value}))}><option value="">All programmes</option>{(programmesQ.data?.programmes??[]).map(p=><option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></FormField>
        <FormField label="Academic session" htmlFor="exam-session"><select className="filter-select" value={exam.academic_session_id} onChange={e=>setExam(v=>({...v,academic_session_id:e.target.value}))}><option value="">All sessions</option>{(sessionsQ.data?.sessions??[]).map(s=><option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}</select></FormField>
        <FormField label="Examination type" htmlFor="exam-kind"><select className="filter-select" value={exam.exam_kind_id} onChange={e=>setExam(v=>({...v,exam_kind_id:e.target.value}))}><option value="">All examination types</option>{(kindsQ.data??[]).map(k=><option key={k.id} value={k.id}>{k.label}</option>)}</select></FormField>
        <FormField label="Attempt category" htmlFor="exam-attempt"><select className="filter-select" value={exam.attempt_type} onChange={e=>setExam(v=>({...v,attempt_type:e.target.value as typeof exam.attempt_type}))}><option value="regular">Regular</option><option value="backlog">Backlog</option><option value="supplementary">Supplementary</option><option value="revaluation">Revaluation</option></select></FormField>
        <FormField label="Amount (₹)" required htmlFor="exam-amount"><Input type="number" min="0" step="0.01" value={exam.amount} onChange={e=>setExam(v=>({...v,amount:e.target.value}))}/></FormField>
      </div><Button disabled={!exam.fee_head_id||!exam.amount||Number(exam.amount)<0} onClick={()=>save(()=>financeService.createExamFee({...exam,fee_head_id:Number(exam.fee_head_id),programme_id:exam.programme_id?Number(exam.programme_id):null,academic_session_id:exam.academic_session_id?Number(exam.academic_session_id):null,exam_kind_id:exam.exam_kind_id?Number(exam.exam_kind_id):null,amount:Number(exam.amount)}),"Examination fee configured.")}>Save Examination Fee</Button></div>
      <div className="institution-admin-panel"><h3>Examination Fee Rules</h3><div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Fee Head</th><th>Programme</th><th>Exam Type</th><th>Attempt</th><th>Amount</th><th>Status</th></tr></thead><tbody>{(examQ.data?.configurations??[]).map(r=><tr key={r.id}><td>{r.fee_head?.name??r.fee_head_id}</td><td>{r.programme?.code??"All"}</td><td>{r.exam_kind?.label??"All"}</td><td>{r.attempt_type}</td><td>₹{Number(r.amount).toLocaleString("en-IN")}</td><td>{r.status}</td></tr>)}</tbody></table></div></div>
    </>}
    {tab==="concessions"&&<>
      <div className="institution-admin-panel"><h3>Create Concession / Scholarship Rule</h3><p className="finance-muted">Rules define permitted concession values. Individual student concessions must be approved and audited when applied to an assessed fee.</p><div className="institution-form-grid">
        <FormField label="Rule code" required htmlFor="rule-code"><Input value={rule.code} onChange={e=>setRule(v=>({...v,code:e.target.value.toUpperCase()}))} placeholder="MERIT10"/></FormField>
        <FormField label="Rule name" required htmlFor="rule-name"><Input value={rule.name} onChange={e=>setRule(v=>({...v,name:e.target.value}))} placeholder="Merit Scholarship"/></FormField>
        <FormField label="Calculation" htmlFor="rule-calculation"><select className="filter-select" value={rule.calculation_type} onChange={e=>setRule(v=>({...v,calculation_type:e.target.value as typeof rule.calculation_type}))}><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select></FormField>
        <FormField label={rule.calculation_type==="percentage"?"Percentage (%)":"Amount (₹)"} required htmlFor="rule-value"><Input type="number" min="0.01" step="0.01" value={rule.value} onChange={e=>setRule(v=>({...v,value:e.target.value}))}/></FormField>
        <FormField label="Maximum concession (₹)" htmlFor="rule-maximum"><Input type="number" min="0" step="0.01" value={rule.maximum_amount} onChange={e=>setRule(v=>({...v,maximum_amount:e.target.value}))}/></FormField>
        <FormField label="Applicable fee head" htmlFor="rule-fee-head"><select className="filter-select" value={rule.fee_head_id} onChange={e=>setRule(v=>({...v,fee_head_id:e.target.value}))}><option value="">All fee heads</option>{heads.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}</select></FormField>
        <FormField label="Applicable programme" htmlFor="rule-programme"><select className="filter-select" value={rule.programme_id} onChange={e=>setRule(v=>({...v,programme_id:e.target.value}))}><option value="">All programmes</option>{(programmesQ.data?.programmes??[]).map(p=><option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></FormField>
        <FormField label="Eligibility / approval notes" htmlFor="rule-notes"><Input value={rule.eligibility_notes} onChange={e=>setRule(v=>({...v,eligibility_notes:e.target.value}))}/></FormField>
      </div><Button disabled={!rule.code.trim()||!rule.name.trim()||!rule.value||Number(rule.value)<=0||(rule.calculation_type==="percentage"&&Number(rule.value)>100)} onClick={()=>save(()=>financeService.createConcessionRule({...rule,value:Number(rule.value),maximum_amount:rule.maximum_amount?Number(rule.maximum_amount):null,fee_head_id:rule.fee_head_id?Number(rule.fee_head_id):null,programme_id:rule.programme_id?Number(rule.programme_id):null}),"Concession rule created.")}>Save Concession Rule</Button></div>
      <div className="institution-admin-panel"><h3>Concession & Scholarship Rules</h3><div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Code</th><th>Name</th><th>Type</th><th>Value</th><th>Fee Head</th><th>Status</th></tr></thead><tbody>{(concessionQ.data?.rules??[]).map(r=><tr key={r.id}><td>{r.code}</td><td>{r.name}</td><td>{r.calculation_type}</td><td>{r.calculation_type==="percentage"?`${r.value}%`:`₹${Number(r.value).toLocaleString("en-IN")}`}</td><td>{r.fee_head_id?heads.find(h=>h.id===r.fee_head_id)?.name??r.fee_head_id:"All"}</td><td>{r.status}</td></tr>)}</tbody></table></div></div>
    </>}
  </div>;
};
export default FinanceConfigurationPage;
