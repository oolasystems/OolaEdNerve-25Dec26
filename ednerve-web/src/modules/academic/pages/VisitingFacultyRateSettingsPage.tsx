import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
  type VisitingFacultyRateSetting,
  type VisitingFacultyRateSettingInput,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
  Badge,
} from "@/shared/ui";

export function VisitingFacultyRateSettingsPage() {
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    visiting_faculty_category_id: "",
    assessment_type: "",
    rate_per_hour: "",
    ta_rate: "",
    da_rate: "",
    effective_from: "",
    effective_to: "",
    is_active: true,
    notes: "",
  });
  const [formError, setFormError] = useState("");

  const buildPayload = (): VisitingFacultyRateSettingInput => ({
    visiting_faculty_category_id: Number(form.visiting_faculty_category_id) || 0,
    assessment_type: form.assessment_type,
    rate_per_hour: form.rate_per_hour === "" ? null : Number(form.rate_per_hour),
    ta_rate: form.ta_rate === "" ? null : Number(form.ta_rate),
    da_rate: form.da_rate === "" ? null : Number(form.da_rate),
    effective_from: form.effective_from || null,
    effective_to: form.effective_to || null,
    is_active: form.is_active,
    notes: form.notes || null,
  });

  const query = useQuery({
    queryKey: ["visiting-faculty-rate-settings"],
    queryFn: visitingFacultyService.listRateSettings,
  });

  const save = useMutation({
    mutationFn: () =>
      editingId
        ? visitingFacultyService.updateRateSetting(editingId, buildPayload())
        : visitingFacultyService.createRateSetting(buildPayload()),
    onSuccess: async () => {
      toast.success(editingId ? "Rate setting updated." : "Rate setting created.");
      setEditingId(null);
      setForm({ visiting_faculty_category_id: "", assessment_type: "", rate_per_hour: "", ta_rate: "", da_rate: "", effective_from: "", effective_to: "", is_active: true, notes: "" });
      setFormError("");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-rate-settings"] });
    },
    onError: (err: unknown) => setFormError(err instanceof Error ? err.message : "Unable to save rate setting."),
  });

  const remove = useMutation({
    mutationFn: (id: number) => visitingFacultyService.deleteRateSetting(id),
    onSuccess: async () => {
      toast.success("Rate setting removed.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-rate-settings"] });
    },
  });

  const beginEdit = (rate: VisitingFacultyRateSetting) => {
    setEditingId(rate.id);
    setForm({
      visiting_faculty_category_id: rate.visiting_faculty_category_id.toString(),
      assessment_type: rate.assessment_type,
      rate_per_hour: rate.rate_per_hour?.toString() ?? "",
      ta_rate: rate.ta_rate?.toString() ?? "",
      da_rate: rate.da_rate?.toString() ?? "",
      effective_from: rate.effective_from ?? "",
      effective_to: rate.effective_to ?? "",
      is_active: rate.is_active,
      notes: rate.notes ?? "",
    });
    setFormError("");
  };

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <Button className="vf-button" onClick={() => {
          setEditingId(null);
          setForm({ visiting_faculty_category_id: "", assessment_type: "", rate_per_hour: "", ta_rate: "", da_rate: "", effective_from: "", effective_to: "", is_active: true, notes: "" });
          setFormError("");
        }}>
          <span>Add Rate Setting</span>
        </Button>
      </div>

      <Card className="vf-card">
        <h2>{editingId ? "Edit Rate Setting" : "Add Rate Setting"}</h2>
        {formError && <p className="vf-form-error">{formError}</p>}
        <div className="vf-form-grid">
          <label>
            <span>Category ID</span>
            <input type="number" value={form.visiting_faculty_category_id} onChange={(e) => setForm({ ...form, visiting_faculty_category_id: e.target.value })} />
          </label>
          <label>
            <span>Assessment Type</span>
            <input value={form.assessment_type} onChange={(e) => setForm({ ...form, assessment_type: e.target.value })} placeholder="e.g., lecture" />
          </label>
          <label>
            <span>Rate per Hour</span>
            <input type="number" value={form.rate_per_hour} onChange={(e) => setForm({ ...form, rate_per_hour: e.target.value })} />
          </label>
          <label>
            <span>TA Rate</span>
            <input type="number" value={form.ta_rate} onChange={(e) => setForm({ ...form, ta_rate: e.target.value })} />
          </label>
          <label>
            <span>DA Rate</span>
            <input type="number" value={form.da_rate} onChange={(e) => setForm({ ...form, da_rate: e.target.value })} />
          </label>
          <label>
            <span>Effective From</span>
            <input type="date" value={form.effective_from} onChange={(e) => setForm({ ...form, effective_from: e.target.value })} />
          </label>
          <label>
            <span>Effective To</span>
            <input type="date" value={form.effective_to} onChange={(e) => setForm({ ...form, effective_to: e.target.value })} />
          </label>
          <label className="vf-checkbox-label">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Active
          </label>
          <label>
            <span>Notes</span>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
        </div>
        <div className="vf-actions">
          <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : editingId ? "Update Rate Setting" : "Create Rate Setting"}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={() => { setEditingId(null); setFormError(""); }}>
              Cancel
            </Button>
          )}
        </div>
      </Card>

      <Card className="vf-card mt-4">
        <h2>Rate Settings</h2>
        {query.isLoading ? (
          <p>Loading rate settings…</p>
        ) : query.isError ? (
          <p>Unable to load rate settings.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Assessment Type</th>
                  <th>Rate/Hour</th>
                  <th>TA Rate</th>
                  <th>DA Rate</th>
                  <th>Effective From</th>
                  <th>Effective To</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data?.rate_settings ?? []).map((rate) => (
                  <tr key={rate.id}>
                    <td>{rate.category?.category_code || rate.visiting_faculty_category_id}</td>
                    <td>{rate.assessment_type}</td>
                    <td>{rate.rate_per_hour?.toFixed(2) ?? "—"}</td>
                    <td>{rate.ta_rate?.toFixed(2) ?? "—"}</td>
                    <td>{rate.da_rate?.toFixed(2) ?? "—"}</td>
                    <td>{rate.effective_from ?? "—"}</td>
                    <td>{rate.effective_to ?? "—"}</td>
                    <td><Badge tone={rate.is_active ? "success" : "danger"}>{rate.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td>
                      <div className="vf-row-actions">
                        <Button variant="outline" onClick={() => beginEdit(rate)}>Edit</Button>
                        <Button variant="outline" tone="danger" disabled={save.isPending} onClick={() => remove.mutate(rate.id)}>Remove</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(query.data?.rate_settings?.length ?? 0) === 0 && (
                  <tr><td colSpan={9}>No rate settings found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
