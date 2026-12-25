import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
  Badge,
  Input,
} from "@/shared/ui";

export function VisitingFacultyClaimsPage() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["visiting-faculty-claims"],
    queryFn: () => visitingFacultyService.listClaims(),
  });

  const submit = useMutation({
    mutationFn: (id: number) => visitingFacultyService.submitClaim(id),
    onSuccess: async () => {
      toast.success("Claim submitted.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-claims"] });
    },
  });

  const verify = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "verified" | "rejected" }) =>
      visitingFacultyService.verifyClaim(id, { status }),
    onSuccess: async () => {
      toast.success("Claim verification updated.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-claims"] });
    },
  });

  const approve = useMutation({
    mutationFn: (id: number) => visitingFacultyService.approveClaim(id),
    onSuccess: async () => {
      toast.success("Claim approved.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-claims"] });
    },
  });

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Input placeholder="Search claims…" />
          <Button variant="outline">Filter</Button>
        </div>
      </div>

      <Card className="vf-card">
        <h2>Remuneration Claims</h2>
        {query.isLoading ? (
          <p>Loading claims…</p>
        ) : query.isError ? (
          <p>Unable to load claims.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Person</th>
                  <th>Type</th>
                  <th>Period</th>
                  <th>Hours</th>
                  <th>Amount</th>
                  <th>Net Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data?.claims ?? []).map((claim) => (
                  <tr key={claim.id}>
                    <td>{claim.appointment?.external_person?.name || "—"}</td>
                    <td>{claim.claim_type}</td>
                    <td>{claim.period_from} to {claim.period_to}</td>
                    <td>{claim.total_hours}</td>
                    <td>{claim.total_amount?.toFixed(2) ?? "0.00"}</td>
                    <td>{claim.net_amount?.toFixed(2) ?? "0.00"}</td>
                    <td>
                      <Badge tone={claim.status === "approved" ? "success" : claim.status === "submitted" ? "warning" : "neutral"}>
                        {claim.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="vf-row-actions">
                        {claim.status === "draft" && (
                          <Button variant="outline" size="sm" onClick={() => submit.mutate(claim.id)}>Submit</Button>
                        )}
                        {claim.status === "submitted" && (
                          <>
                            <Button variant="outline" size="sm" onClick={() => verify.mutate({ id: claim.id, status: "verified" })}>Verify</Button>
                            <Button variant="outline" tone="danger" size="sm" onClick={() => verify.mutate({ id: claim.id, status: "rejected" })}>Reject</Button>
                          </>
                        )}
                        {claim.status === "verified" && (
                          <Button variant="outline" size="sm" onClick={() => approve.mutate(claim.id)}>Approve</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {(query.data?.claims?.length ?? 0) === 0 && (
                  <tr><td colSpan={8}>No claims found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
