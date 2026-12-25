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

export function VisitingFacultyAppointmentsPage() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["visiting-faculty-appointments"],
    queryFn: () => visitingFacultyService.listAppointments(),
  });

  const approve = useMutation({
    mutationFn: (id: number) => visitingFacultyService.approveAppointment(id),
    onSuccess: async () => {
      toast.success("Appointment approved.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-appointments"] });
    },
  });

  const deactivate = useMutation({
    mutationFn: (id: number) => visitingFacultyService.deactivateAppointment(id),
    onSuccess: async () => {
      toast.success("Appointment deactivated.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-appointments"] });
    },
  });

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Input placeholder="Search appointments…" />
          <Button variant="outline">Filter</Button>
        </div>
      </div>

      <Card className="vf-card">
        <h2>Appointment List</h2>
        {query.isLoading ? (
          <p>Loading appointments…</p>
        ) : query.isError ? (
          <p>Unable to load appointments.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Person</th>
                  <th>Category</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Validity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data?.appointments ?? []).map((apt) => (
                  <tr key={apt.id}>
                    <td>{apt.external_person?.name || "—"}</td>
                    <td>{apt.category?.category_code ?? "—"}</td>
                    <td>{apt.department}</td>
                    <td>{apt.designation}</td>
                    <td>{apt.contract_validity_from} to {apt.contract_validity_to || "—"}</td>
                    <td>
                      <Badge tone={apt.status === "approved" ? "success" : apt.status === "active" ? "info" : "warning"}>
                        {apt.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="vf-row-actions">
                        {apt.status === "pending" && (
                          <Button variant="outline" size="sm" onClick={() => approve.mutate(apt.id)}>Approve</Button>
                        )}
                        <Button variant="outline" tone="danger" size="sm" onClick={() => deactivate.mutate(apt.id)}>Deactivate</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!(query.data?.appointments?.length ?? 0) && (
                  <tr><td colSpan={7}>No appointments found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
