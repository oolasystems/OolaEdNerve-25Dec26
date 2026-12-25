import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
  type VisitingFacultyWorkload,
  type VisitingFacultyWorkloadInput,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
  Badge,
} from "@/shared/ui";

export function VisitingFacultyWorkloadPage() {
  const qc = useQueryClient();
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    subject_allocation_id: "",
    week_start_date: "",
    month: "",
    lecture_hours: "",
    tutorial_hours: "",
    practical_hours: "",
    status: "",
    notes: "",
  });
  const [formError, setFormError] = useState("");

  const appointmentsQuery = useQuery({
    queryKey: ["visiting-faculty-appointments"],
    queryFn: () => visitingFacultyService.listAppointments(),
  });

  const query = useQuery({
    queryKey: ["visiting-faculty-workload", selectedAppointmentId],
    queryFn: () =>
      selectedAppointmentId
        ? visitingFacultyService.listWorkload(selectedAppointmentId)
        : Promise.resolve([] as VisitingFacultyWorkload[]),
    enabled: !!selectedAppointmentId,
  });

  const buildPayload = (): VisitingFacultyWorkloadInput => ({
    appointment_id: selectedAppointmentId ?? 0,
    subject_allocation_id: form.subject_allocation_id ? Number(form.subject_allocation_id) : null,
    week_start_date: form.week_start_date || null,
    month: form.month || null,
    lecture_hours: Number(form.lecture_hours) || 0,
    tutorial_hours: Number(form.tutorial_hours) || 0,
    practical_hours: Number(form.practical_hours) || 0,
    total_hours:
      (Number(form.lecture_hours) || 0) +
      (Number(form.tutorial_hours) || 0) +
      (Number(form.practical_hours) || 0),
    calculated_honorarium: null,
    status: form.status || "pending",
    notes: form.notes || null,
  });

  const save = useMutation({
    mutationFn: () => {
      if (!selectedAppointmentId) throw new Error("Select an appointment first.");
      return editingId
        ? visitingFacultyService.updateWorkload(selectedAppointmentId, editingId, buildPayload())
        : visitingFacultyService.createWorkload(selectedAppointmentId, buildPayload());
    },
    onSuccess: async () => {
      toast.success(editingId ? "Workload updated." : "Workload entry created.");
      setEditingId(null);
      setFormError("");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-workload", selectedAppointmentId] });
    },
    onError: (err: unknown) => setFormError(err instanceof Error ? err.message : "Unable to save workload."),
  });

  const remove = useMutation({
    mutationFn: (id: number) => {
      if (!selectedAppointmentId) throw new Error("Select an appointment first.");
      return visitingFacultyService.deleteWorkload(selectedAppointmentId, id);
    },
    onSuccess: async () => {
      toast.success("Workload entry removed.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-workload", selectedAppointmentId] });
    },
  });

  const beginEdit = (wl: VisitingFacultyWorkload) => {
    setEditingId(wl.id);
    setForm({
      subject_allocation_id: String(wl.subject_allocation_id ?? ""),
      week_start_date: wl.week_start_date ?? "",
      month: wl.month ?? "",
      lecture_hours: wl.lecture_hours.toString(),
      tutorial_hours: wl.tutorial_hours.toString(),
      practical_hours: wl.practical_hours.toString(),
      status: wl.status,
      notes: wl.notes ?? "",
    });
    setFormError("");
  };

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <select
            aria-label="Select appointment"
            value={selectedAppointmentId ?? ""}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              setSelectedAppointmentId(e.target.value === "" ? null : parsed);
              setEditingId(null);
            }}
          >
            <option value="">Select appointment…</option>
            {(appointmentsQuery.data?.appointments ?? []).map((apt) => (
              <option key={apt.id} value={apt.id}>
                #{apt.id} — {apt.external_person?.name || "—"} ({apt.department})
              </option>
            ))}
          </select>
        </div>
        <Button className="vf-button" onClick={() => {
          setEditingId(null);
          setForm({ subject_allocation_id: "", week_start_date: "", month: "", lecture_hours: "", tutorial_hours: "", practical_hours: "", status: "", notes: "" });
          setFormError("");
        }}>
          <span>Add Workload Entry</span>
        </Button>
      </div>

      <Card className="vf-card">
        <h2>{editingId ? "Edit Workload Entry" : "Add Workload Entry"}</h2>
        {formError && <p className="vf-form-error">{formError}</p>}
        <div className="vf-form-grid">
          <label>
            <span>Subject Allocation ID</span>
            <input value={form.subject_allocation_id} onChange={(e) => setForm({ ...form, subject_allocation_id: e.target.value })} />
          </label>
          <label>
            <span>Week Start Date</span>
            <input type="date" value={form.week_start_date} onChange={(e) => setForm({ ...form, week_start_date: e.target.value })} />
          </label>
          <label>
            <span>Month</span>
            <input type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
          </label>
          <label>
            <span>Lecture Hours</span>
            <input type="number" value={form.lecture_hours} onChange={(e) => setForm({ ...form, lecture_hours: e.target.value })} />
          </label>
          <label>
            <span>Tutorial Hours</span>
            <input type="number" value={form.tutorial_hours} onChange={(e) => setForm({ ...form, tutorial_hours: e.target.value })} />
          </label>
          <label>
            <span>Practical Hours</span>
            <input type="number" value={form.practical_hours} onChange={(e) => setForm({ ...form, practical_hours: e.target.value })} />
          </label>
          <label>
            <span>Status</span>
            <input value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} placeholder="pending/verified/approved/paid" />
          </label>
          <label>
            <span>Notes</span>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
        </div>
        <div className="vf-actions">
          <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : editingId ? "Update Entry" : "Add Entry"}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={() => { setEditingId(null); setFormError(""); }}>
              Cancel
            </Button>
          )}
        </div>
      </Card>

      <Card className="vf-card mt-4">
        <h2>Workload Entries</h2>
        {!selectedAppointmentId ? (
          <p>Select an appointment to view workload entries.</p>
        ) : query.isLoading ? (
          <p>Loading workload…</p>
        ) : query.isError ? (
          <p>Unable to load workload entries.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Allocation</th>
                  <th>Week Start</th>
                  <th>Month</th>
                  <th>Lectures</th>
                  <th>Tutorials</th>
                  <th>Practicals</th>
                  <th>Total Hours</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((wl) => (
                  <tr key={wl.id}>
                    <td>{wl.subject_allocation_id ?? "—"}</td>
                    <td>{wl.week_start_date ?? "—"}</td>
                    <td>{wl.month ?? "—"}</td>
                    <td>{wl.lecture_hours}</td>
                    <td>{wl.tutorial_hours}</td>
                    <td>{wl.practical_hours}</td>
                    <td>{wl.total_hours}</td>
                    <td><Badge tone={wl.status === "approved" ? "success" : "warning"}>{wl.status}</Badge></td>
                    <td>
                      <div className="vf-row-actions">
                        <Button variant="outline" onClick={() => beginEdit(wl)}>Edit</Button>
                        <Button variant="outline" tone="danger" disabled={save.isPending} onClick={() => remove.mutate(wl.id)}>Remove</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(query.data ?? []).length === 0 && (
                  <tr><td colSpan={9}>No workload entries found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
