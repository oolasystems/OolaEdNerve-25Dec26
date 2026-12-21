import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { financeService } from "../../../shared/services/finance-service";
import "../finance.css";
import { Alert, Badge } from "../../../shared/ui";

const METHOD_LABEL: Record<string, string> = {
  online: "Online – student's registered/original account",
  bank_transfer: "Bank transfer",
  cheque: "Cheque",
  demand_draft: "Banker's order / Demand draft",
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  other: "Other",
};
const money = (v: string | number) => `₹${Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error !== "object" || error === null || !("response" in error)) return fallback;
  const response = error.response;
  if (typeof response !== "object" || response === null || !("data" in response)) return fallback;
  const data = response.data;
  if (typeof data !== "object" || data === null || !("message" in data)) return fallback;
  return typeof data.message === "string" && data.message.length > 0 ? data.message : fallback;
};

type RefundRow = {
  id: number; fee_payment_id: number; student_profile_id: number; refund_number: string;
  amount: string; reason: string; status: string; rejection_reason?: string | null;
  refund_method?: string | null; transaction_reference?: string | null;
  payment?: { receipt_number?: string };
  student_profile?: { user?: { name: string; email: string } };
  requester?: { name: string };
};

const FinanceReceiptsPage = () => {
  const qc = useQueryClient();
  const [processingRefund, setProcessingRefund] = useState<RefundRow | null>(null);
  const [method, setMethod] = useState("online");
  const [reference, setReference] = useState("");
  const [confirming, setConfirming] = useState(false);
  const receiptsQuery = useQuery({ queryKey: ["finance", "receipts"], queryFn: () => financeService.getReceipts({ per_page: 50 }) });
  const refundsQuery = useQuery({ queryKey: ["finance", "refunds"], queryFn: () => financeService.getRefunds({ per_page: 100 }) });
  const payments = (receiptsQuery.data?.data ?? []) as Array<{ id: number; student_profile_id: number; receipt_number?: string; amount: string; payment_method: string; reference?: string | null; paid_at: string; student_profile?: { user?: { id: number; name: string; email: string } } }>;
  const refunds = (refundsQuery.data?.data ?? []) as RefundRow[];

  const refresh = async () => { await Promise.all([qc.invalidateQueries({ queryKey: ["finance", "receipts"] }), qc.invalidateQueries({ queryKey: ["finance", "refunds"] })]); };
  const reject = async (r: RefundRow) => {
    const reason = window.prompt("Reason for rejecting this refund:");
    if (!reason?.trim()) return;
    try { await financeService.rejectRefund(r.id, reason.trim()); toast.success("Refund request rejected."); await refresh(); }
    catch (error: unknown) { toast.error(getErrorMessage(error, "Unable to reject refund.")); }
  };
  const openProcessing = (r: RefundRow) => {
    setMethod("online");
    setReference("");
    setProcessingRefund(r);
  };
  const process = async () => {
    if (!processingRefund || confirming) return;
    setConfirming(true);
    try {
      await financeService.processRefund(processingRefund.id, {
        refund_method: method,
        transaction_reference: reference.trim() || undefined,
      });
      toast.success("Refund processing recorded. The student has been notified.");
      setProcessingRefund(null);
      await refresh();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Unable to record refund processing."));
    } finally {
      setConfirming(false);
    }
  };

  return <div className="finance-page">
    {receiptsQuery.isError && <Alert tone="error">Unable to load receipts. <button type="button" onClick={() => void receiptsQuery.refetch()}>Retry</button></Alert>}
    <div className="institution-admin-panel">
      <h3>Recent receipts</h3>
      {receiptsQuery.isLoading ? <p>Loading receipts...</p> : payments.length === 0 ? <p className="finance-muted">No payments recorded yet.</p> :
        <div className="finance-table-wrap">
          <table className="finance-table finance-receipts-table">
            <colgroup>
              <col style={{ width: "15%" }} /><col style={{ width: "22%" }} /><col style={{ width: "12%" }} />
              <col style={{ width: "9%" }} /><col style={{ width: "19%" }} /><col style={{ width: "11%" }} /><col style={{ width: "12%" }} />
            </colgroup>
            <thead><tr>
              <th className="finance-table-heading">Receipt</th><th className="finance-table-heading">Student</th>
              <th className="finance-table-heading finance-amount-heading">Amount</th><th className="finance-table-heading">Method</th>
              <th className="finance-table-heading">Reference</th><th className="finance-table-heading">Date</th><th className="finance-table-heading">Refund status</th>
            </tr></thead>
            <tbody>
              {payments.map(p => <tr key={p.id}>
                <td className="finance-table-cell"><span className="institution-mono">{p.receipt_number ?? "—"}</span></td>
                <td className="finance-table-cell"><strong>{p.student_profile?.user?.name ?? "—"}</strong><div className="institution-mono finance-receipt-email">{p.student_profile?.user?.email ?? ""}</div></td>
                <td className="finance-table-cell finance-amount-cell">{money(p.amount)}</td>
                <td className="finance-table-cell"><Badge tone="info">{METHOD_LABEL[p.payment_method] ?? p.payment_method}</Badge></td>
                <td className="finance-table-cell"><span className="institution-mono">{p.reference ?? "—"}</span></td>
                <td className="finance-table-cell">{String(p.paid_at).slice(0, 10)}</td>
                <td className="finance-table-cell">{(() => {
                  const related = refunds.filter((r) => r.fee_payment_id === p.id);
                  if (!related.length) return <span className="finance-muted">No refund</span>;
                  const latest = related[0];
                  return <><Badge tone={latest.status === "processed" ? "success" : latest.status === "rejected" ? "danger" : "warning"}>{latest.status.replaceAll("_", " ")}</Badge><div className="finance-muted">{related.length} request(s)</div></>;
                })()}</td>
              </tr>)}
            </tbody>
          </table>
        </div>}
    </div>
    <div className="institution-admin-panel">
      <h3>Refund requests</h3>
      {refundsQuery.isError && <Alert tone="error">{getErrorMessage(refundsQuery.error, "Unable to load refund requests.")}{" "}<button type="button" onClick={() => void refundsQuery.refetch()}>Retry</button></Alert>}
      {refundsQuery.isLoading ? <p>Loading refund requests...</p> : refundsQuery.isError ? null : refunds.length === 0 ? <p className="finance-muted">No refund requests have been submitted.</p> :
        <div className="finance-table-wrap">
          <table className="finance-table">
            <thead><tr>
              <th className="finance-table-heading">Refund</th><th className="finance-table-heading">Receipt / Student</th>
              <th className="finance-table-heading finance-amount-heading">Amount</th><th className="finance-table-heading">Reason</th>
              <th className="finance-table-heading">Status</th><th className="finance-table-heading">Requested by</th><th className="finance-table-heading">Actions</th>
            </tr></thead>
            <tbody>
              {refunds.map(r => <tr key={r.id}>
                <td className="finance-table-cell"><span className="institution-mono">{r.refund_number}</span></td>
                <td className="finance-table-cell">{r.payment?.receipt_number ?? `Payment #${r.fee_payment_id}`}<div>{r.student_profile?.user?.name ?? "—"}</div></td>
                <td className="finance-table-cell finance-amount-cell">{money(r.amount)}</td>
                <td className="finance-table-cell">{r.reason}</td>
                <td className="finance-table-cell"><Badge tone={r.status === "processed" ? "success" : r.status === "rejected" ? "danger" : "warning"}>{r.status.replaceAll("_", " ")}</Badge>{r.rejection_reason && <div>{r.rejection_reason}</div>}</td>
                <td className="finance-table-cell">{r.requester?.name ?? "—"}</td>
                <td className="finance-table-cell">{r.status === "pending_approval" || r.status === "approved" ?
                  <><button type="button" onClick={() => openProcessing(r)}>Process refund</button> <button type="button" onClick={() => void reject(r)}>Reject</button></> :
                  r.status === "processed" ? <span>{METHOD_LABEL[r.refund_method ?? ""] ?? r.refund_method} {r.transaction_reference ?? ""}</span> : "—"}</td>
              </tr>)}
            </tbody>
          </table>
        </div>}
    </div>
    {processingRefund && <div className="finance-modal-backdrop" role="presentation">
      <section className="finance-refund-dialog" role="dialog" aria-modal="true" aria-labelledby="refund-dialog-title">
        <h3 id="refund-dialog-title">Confirm student refund</h3>
        <p><strong>Student:</strong> {processingRefund.student_profile?.user?.name ?? "—"}</p>
        <p><strong>Refund number:</strong> {processingRefund.refund_number}</p>
        <p><strong>Amount:</strong> {money(processingRefund.amount)}</p>
        <label htmlFor="refund-method">Refund payment method</label>
        <select id="refund-method" value={method} onChange={e => setMethod(e.target.value)}>
          <option value="online">Online – student's registered/original account (default)</option>
          <option value="bank_transfer">Bank transfer</option>
          <option value="cheque">Cheque</option>
          <option value="demand_draft">Banker's order / Demand draft</option>
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="card">Card</option>
          <option value="other">Other</option>
        </select>
        <label htmlFor="refund-reference">Transaction / instrument reference (optional)</label>
        <input id="refund-reference" value={reference} onChange={e => setReference(e.target.value)} maxLength={120} placeholder="Enter reference number, if available" />
        <p className="finance-muted">Confirm only after the refund has been initiated or paid. This action records the refund as processed and cannot be repeated.</p>
        <div className="finance-refund-actions">
          <button type="button" disabled={confirming} onClick={() => setProcessingRefund(null)}>Cancel</button>
          <button type="button" disabled={confirming} onClick={() => void process()}>{confirming ? "Processing…" : "Confirm refund"}</button>
        </div>
      </section>
    </div>}
  </div>;
};
export default FinanceReceiptsPage;
