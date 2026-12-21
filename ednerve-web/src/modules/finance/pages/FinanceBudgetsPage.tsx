import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Plus, Send, Layout } from "lucide-react";
import { Button, FormField, Input, Spinner } from "../../../shared/ui";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { useAuth } from "../../../contexts/AuthContext";
import { canAccess, toRbacSubject } from "../../../shared/lib/rbac";
import { financeAccountingService } from "../../../shared/services/finance-service";
import "../finance.css";

const FinanceBudgetsPage = () => {
  const { user } = useAuth();
  const canManage = canAccess(toRbacSubject(user), ["institution"], ["finance.budgets.manage"]);
  const canApprove = canAccess(toRbacSubject(user), ["institution"], ["finance.budgets.approve"]);
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const accountsQ = useQuery({ queryKey: ["finance", "accounts"], queryFn: financeAccountingService.getAccounts });
  const periodsQ = useQuery({ queryKey: ["finance", "periods"], queryFn: financeAccountingService.getPeriods });
  const budgetsQ = useQuery({ queryKey: ["finance", "budgets"], queryFn: () => financeAccountingService.getBudgets() });
  const varianceQ = useQuery({ queryKey: ["finance", "budget-variance"], queryFn: () => financeAccountingService.getBudgetVariance() });
  const [form, setForm] = useState({ financial_period_id: "", code: "", name: "", notes: "" });
  const [lines, setLines] = useState([{ finance_account_id: "", allocated_amount: "" }]);
  const run = async (action: () => Promise<unknown>, message: string) => {
    setError("");
    try {
      await action();
      await qc.invalidateQueries({ queryKey: ["finance", "budgets"] });
      await qc.invalidateQueries({ queryKey: ["finance", "budget-variance"] });
      toast.success(message);
    } catch (e) { setError(getApiErrorMessage(e, "Unable to complete budget action.")); }
  };
  if (accountsQ.isLoading || periodsQ.isLoading || budgetsQ.isLoading) return <div className="dashboard-state"><Spinner size={22}/><p>Loading budgets...</p></div>;
  const accounts = (accountsQ.data?.accounts ?? []).filter(a => a.status === "active" && ["expense", "asset"].includes(a.account_type));
  const periods = (periodsQ.data?.periods ?? []).filter(p => p.status === "open");
  const budgets = budgetsQ.data?.budgets ?? [];
  return <div className="finance-page">
    <section className="institution-admin-panel finance-panel-spaced">
      <h2>Budget Management</h2>
      <p className="finance-muted">Prepare annual or period budgets by expense and asset account, submit them for approval, and retain an auditable approval history.</p>
      {error && <div className="institution-form-alert" role="alert">{error}</div>}
    </section>
    {canManage && <section className="institution-admin-panel">
      <h3>Create Budget</h3>
      <div className="institution-form-grid">
        <FormField label="Financial period" htmlFor="finance-budget-period" required><select className="filter-select" value={form.financial_period_id} onChange={e=>setForm(v=>({...v,financial_period_id:e.target.value}))}><option value="">Select period</option>{periods.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></FormField>
        <FormField label="Budget code" htmlFor="finance-budget-code" required><Input value={form.code} onChange={e=>setForm(v=>({...v,code:e.target.value.toUpperCase()}))} placeholder="BUD-2026-001"/></FormField>
        <FormField label="Budget name" htmlFor="finance-budget-name" required><Input value={form.name} onChange={e=>setForm(v=>({...v,name:e.target.value}))} placeholder="Academic Operations Budget"/></FormField>
        <FormField label="Notes" htmlFor="finance-budget-notes"><Input value={form.notes} onChange={e=>setForm(v=>({...v,notes:e.target.value}))} placeholder="Optional notes"/></FormField>
      </div>
      <h4>Account Allocations</h4>
      {lines.map((line,index)=><div className="institution-form-grid" key={index}>
        <FormField label={`Account ${index+1}`} htmlFor={`finance-budget-line-${index+1}-account`} required><select className="filter-select" value={line.finance_account_id} onChange={e=>setLines(v=>v.map((x,i)=>i===index?{...x,finance_account_id:e.target.value}:x))}><option value="">Select expense / asset account</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}</select></FormField>
        <FormField label="Allocated amount (₹)" htmlFor={`finance-budget-line-${index+1}-amount`} required><Input type="number" min="0.01" step="0.01" value={line.allocated_amount} onChange={e=>setLines(v=>v.map((x,i)=>i===index?{...x,allocated_amount:e.target.value}:x))}/></FormField>
        {lines.length>1&&<Button type="button" variant="secondary" onClick={()=>setLines(v=>v.filter((_,i)=>i!==index))}>Remove</Button>}
      </div>)}
      <div className="institution-directory-toolbar">
        <Button type="button" variant="secondary" onClick={()=>setLines(v=>[...v,{finance_account_id:"",allocated_amount:""}])}><Plus size={15}/> Add allocation</Button>
        <Button disabled={!form.financial_period_id||!form.code.trim()||!form.name.trim()||lines.some(l=>!l.finance_account_id||Number(l.allocated_amount)<=0)||new Set(lines.map(l=>l.finance_account_id)).size!==lines.length} onClick={()=>run(async()=>{
          await financeAccountingService.createBudget({
            financial_period_id:Number(form.financial_period_id),code:form.code,name:form.name,notes:form.notes,
            lines:lines.map(l=>({finance_account_id:Number(l.finance_account_id),allocated_amount:Number(l.allocated_amount)})),
          });
          setForm({financial_period_id:"",code:"",name:"",notes:""});
          setLines([{finance_account_id:"",allocated_amount:""}]);
        },"Draft budget created.")}><Plus size={16}/> Create Draft Budget</Button>
      </div>
    </section>}
    <section className="institution-admin-panel">
      <h3>Institution Budgets</h3>
      <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Code</th><th>Budget</th><th>Period</th><th>Allocated</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        {budgets.map(b=><tr key={b.id}><td>{b.code}</td><td><strong>{b.name}</strong></td><td>{b.period?.name??"—"}</td><td>₹{b.lines.reduce((sum,l)=>sum+Number(l.allocated_amount),0).toLocaleString("en-IN")}</td><td>{b.status}</td><td><span className="institution-row-actions">
          {canManage&&b.status==="draft"&&<Button size="sm" variant="secondary" onClick={()=>run(()=>financeAccountingService.submitBudget(b.id),"Budget submitted for approval.")}><Send size={14}/> Submit</Button>}
          {canApprove&&b.status==="submitted"&&<Button size="sm" onClick={()=>run(()=>financeAccountingService.approveBudget(b.id),"Budget approved.")}><CheckCircle2 size={14}/> Approve</Button>}
          {canApprove&&b.status==="submitted"&&<Button size="sm" variant="secondary" onClick={()=>{
            const reason = window.prompt("Enter the reason for rejecting this budget:");
            if (reason?.trim()) void run(()=>financeAccountingService.rejectBudget(b.id,reason.trim()),"Budget rejected.");
          }}>Reject</Button>}
          {canManage&&["draft","approved","rejected"].includes(b.status)&&<Button size="sm" variant="secondary" onClick={()=>{
            const reason = window.prompt("Enter the revision reason:");
            if (!reason?.trim()) return;
            const title = window.prompt("Enter the revised budget title (optional):");
            void run(async()=>{
              const current = budgets.find(x=>x.id===b.id);
              await financeAccountingService.reviseBudget(b.id,{
                revision_reason:reason.trim(),
                title:title?.trim()||undefined,
                lines:(current?.lines??[]).map((l)=>({finance_account_id:Number(l.finance_account_id),allocated_amount:Number(l.allocated_amount),notes:l.notes??undefined})),
              });
            },"Budget revision created as draft.");
          }}><Layout size={14}/> Revise</Button>}
        </span></td></tr>)}
        {budgets.length===0&&<tr><td colSpan={6}>No budgets created yet.</td></tr>}
      </tbody></table></div>
    </section>
    <section className="institution-admin-panel">
      <h3>Budget Variance</h3><p className="finance-muted">Compare allocated versus actual spend per budget, with encumbrance from approved purchase orders.</p>
      {varianceQ.isLoading&&<Spinner size={18}/>}
      {varianceQ.data&&<div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Budget code</th><th>Title</th><th>Department</th><th>Status</th><th>Allocated</th><th>Actual</th><th>Encumbered</th><th>Available</th><th>Utilization</th><th>Alert</th></tr></thead><tbody>
        {(varianceQ.data.variance_report??[]).map((r:{id:number;budget_code:string;title:string;department_name:string;status:string;allocated_amount:number;actual_amount:number;encumbered_amount:number;available_balance:number;utilization_percent:number;threshold_alert:boolean})=>(
          <tr key={String(r.id)}><td>{r.budget_code}</td><td>{r.title}</td><td>{r.department_name}</td><td>{r.status}</td><td>₹{Number(r.allocated_amount).toLocaleString("en-IN")}</td><td>₹{Number(r.actual_amount).toLocaleString("en-IN")}</td><td>₹{Number(r.encumbered_amount).toLocaleString("en-IN")}</td><td>₹{Number(r.available_balance).toLocaleString("en-IN")}</td><td>{r.utilization_percent}%</td><td>{r.threshold_alert?<span style={{color:"#dc2626"}}>Threshold exceeded</span>:"—"}</td></tr>
        ))}
      </tbody></table></div>}
    </section>
  </div>;
};
export default FinanceBudgetsPage;
