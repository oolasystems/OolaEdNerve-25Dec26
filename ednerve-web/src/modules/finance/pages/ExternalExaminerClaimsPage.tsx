import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import apiClient from "../../../shared/lib/api-client";
import { Button } from "../../../shared/ui";
type Handoff = {
  id: number;
  reference: string;
  examination_title: string;
  examiner_name: string | null;
  scheduled_date: string | null;
  amount: number | string;
  status: "pending" | "processing" | "paid" | "rejected";
  payment_reference?: string | null;
};
const buttonClass = "rounded-md border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--muted)]";
export default function ExternalExaminerClaimsPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["finance-external-examiner-handoffs"],
    queryFn: async () => (await apiClient.get<{ handoffs: Handoff[] }>("/finance/external-examiner-handoffs")).data.handoffs,
  });
  const update = useMutation({
    mutationFn: (value: { id: number; status: "processing" | "paid" | "rejected"; payment_reference?: string; note?: string }) =>
      apiClient.patch(`/finance/external-examiner-handoffs/${value.id}`, value),
    onSuccess: async () => {
      toast.success("Finance claim status updated.");
      await qc.invalidateQueries({ queryKey: ["finance-external-examiner-handoffs"] });
    },
    onError: () => toast.error("Unable to update Finance claim status."),
  });
  return <main className="examiner-page">
    <section className="examiner-panel">
      <div className="examiner-section-heading">
        <h2>External Examiner Claims</h2>
        <p>Claims verified by the Examination Office and formally handed over for Finance processing.</p>
      </div>
      {query.isLoading ? <p>Loading claims…</p> : query.isError ? <p role="alert">Unable to load Finance claims.</p> :
        <div className="examiner-table-wrap"><table className="examiner-table">
          <thead><tr><th>Reference</th><th>Examination</th><th>Examiner</th><th>Date</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{(query.data ?? []).map((claim) => <tr key={claim.id}>
            <td>{claim.reference}</td><td>{claim.examination_title}</td><td>{claim.examiner_name ?? "—"}</td>
            <td>{claim.scheduled_date ? new Date(`${claim.scheduled_date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN") : "—"}</td>
            <td>{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(claim.amount))}</td>
            <td>{claim.status}</td><td><div className="examiner-actions">
              {claim.status === "pending" && <Button className={buttonClass} disabled={update.isPending} onClick={() => update.mutate({ id: claim.id, status: "processing" })}>Start processing</Button>}
              {claim.status === "processing" && <Button className={buttonClass} disabled={update.isPending} onClick={() => { const reference = window.prompt("Enter payment reference"); if (reference?.trim()) update.mutate({ id: claim.id, status: "paid", payment_reference: reference.trim() }); }}>Mark paid</Button>}
              {(claim.status === "pending" || claim.status === "processing") && <Button className={buttonClass} disabled={update.isPending} onClick={() => { const note = window.prompt("Reason for rejecting this claim"); if (note?.trim()) update.mutate({ id: claim.id, status: "rejected", note: note.trim() }); }}>Reject</Button>}
              {claim.status === "paid" && <span>{claim.payment_reference || "Payment recorded"}</span>}
            </div></td>
          </tr>)}{!query.data?.length && <tr><td colSpan={7}>No external examiner claims have been handed to Finance.</td></tr>}</tbody>
        </table></div>}
    </section>
  </main>;
}
