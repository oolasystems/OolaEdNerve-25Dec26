import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
  type VisitingFaculty,
  type VisitingFacultyQualification,
  type VisitingFacultyQualificationInput,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
} from "@/shared/ui";

export function VisitingFacultyQualificationsPage() {
  const qc = useQueryClient();
  const [selectedPersonId, setSelectedPersonId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    qualification_type: "",
    qualification_name: "",
    institution_name: "",
    field_of_study: "",
    year_of_completion: "",
    grade_or_division: "",
    details: "",
    is_primary: false,
  });
  const [formError, setFormError] = useState("");

  const peopleQuery = useQuery({
    queryKey: ["visiting-faculty"],
    queryFn: () => visitingFacultyService.listProfiles(),
  });

  const query = useQuery({
    queryKey: ["visiting-faculty-qualifications", selectedPersonId],
    queryFn: () =>
      selectedPersonId
        ? visitingFacultyService.listQualifications(selectedPersonId)
        : Promise.resolve([] as VisitingFacultyQualification[]),
    enabled: !!selectedPersonId,
  });

  const save = useMutation({
    mutationFn: () => {
      if (!selectedPersonId) throw new Error("Select a person first.");
      return editingId
        ? visitingFacultyService.updateQualification(selectedPersonId, editingId, form as VisitingFacultyQualificationInput)
        : visitingFacultyService.createQualification(selectedPersonId, form as VisitingFacultyQualificationInput);
    },
    onSuccess: async () => {
      toast.success(editingId ? "Qualification updated." : "Qualification added.");
      setEditingId(null);
      setForm({ qualification_type: "", qualification_name: "", institution_name: "", field_of_study: "", year_of_completion: "", grade_or_division: "", details: "", is_primary: false });
      setFormError("");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-qualifications", selectedPersonId] });
    },
    onError: (err: unknown) => setFormError(err instanceof Error ? err.message : "Unable to save qualification."),
  });

  const remove = useMutation({
    mutationFn: (id: number) => {
      if (!selectedPersonId) throw new Error("Select a person first.");
      return visitingFacultyService.removeQualification(selectedPersonId, id);
    },
    onSuccess: async () => {
      toast.success("Qualification removed.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-qualifications", selectedPersonId] });
    },
  });

  const beginEdit = (cat: VisitingFacultyQualification) => {
    setEditingId(cat.id);
    setForm({
      qualification_type: cat.qualification_type,
      qualification_name: cat.qualification_name,
      institution_name: cat.institution_name,
      field_of_study: cat.field_of_study ?? "",
      year_of_completion: cat.year_of_completion ?? "",
      grade_or_division: cat.grade_or_division ?? "",
      details: cat.details ?? "",
      is_primary: cat.is_primary,
    });
    setFormError("");
  };

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <select
            aria-label="Select person"
            value={selectedPersonId ?? ""}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              setSelectedPersonId(e.target.value === "" ? null : parsed);
              setEditingId(null);
            }}
          >
            <option value="">Select person…</option>
            {(peopleQuery.data ?? []).map((person: VisitingFaculty) => (
              <option key={person.id} value={person.id}>
                {person.name || person.email || `#${person.id}`}
              </option>
            ))}
          </select>
        </div>
        <Button className="vf-button" onClick={() => {
          setEditingId(null);
          setForm({ qualification_type: "", qualification_name: "", institution_name: "", field_of_study: "", year_of_completion: "", grade_or_division: "", details: "", is_primary: false });
          setFormError("");
        }}>
          <span>Add Qualification</span>
        </Button>
      </div>

      <Card className="vf-card">
        <h2>{editingId ? "Edit Qualification" : "Add Qualification"}</h2>
        {formError && <p className="vf-form-error">{formError}</p>}
        <div className="vf-form-grid">
          <label>
            <span>Qualification Type</span>
            <input value={form.qualification_type} onChange={(e) => setForm({ ...form, qualification_type: e.target.value })} placeholder="e.g., Degree" />
          </label>
          <label>
            <span>Qualification Name</span>
            <input value={form.qualification_name} onChange={(e) => setForm({ ...form, qualification_name: e.target.value })} placeholder="e.g., PhD in Computer Science" />
          </label>
          <label>
            <span>Institution Name</span>
            <input value={form.institution_name} onChange={(e) => setForm({ ...form, institution_name: e.target.value })} placeholder="e.g., University" />
          </label>
          <label>
            <span>Field of Study</span>
            <input value={form.field_of_study} onChange={(e) => setForm({ ...form, field_of_study: e.target.value })} placeholder="e.g., Machine Learning" />
          </label>
          <label>
            <span>Year of Completion</span>
            <input type="number" value={form.year_of_completion} onChange={(e) => setForm({ ...form, year_of_completion: e.target.value })} placeholder="e.g., 2015" />
          </label>
          <label>
            <span>Grade / Division</span>
            <input value={form.grade_or_division} onChange={(e) => setForm({ ...form, grade_or_division: e.target.value })} placeholder="e.g., First Class" />
          </label>
          <label>
            <span>Details</span>
            <input value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Additional details" />
          </label>
          <label className="vf-checkbox-label">
            <input type="checkbox" checked={form.is_primary} onChange={(e) => setForm({ ...form, is_primary: e.target.checked })} />
            Primary Qualification
          </label>
        </div>
        <div className="vf-actions">
          <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : editingId ? "Update Qualification" : "Add Qualification"}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={() => { setEditingId(null); setFormError(""); }}>
              Cancel
            </Button>
          )}
        </div>
      </Card>

      <Card className="vf-card mt-4">
        <h2>Qualifications List</h2>
        {!selectedPersonId ? (
          <p>Select a person to view their qualifications.</p>
        ) : query.isLoading ? (
          <p>Loading qualifications…</p>
        ) : query.isError ? (
          <p>Unable to load qualifications.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Qualification</th>
                  <th>Institution</th>
                  <th>Field</th>
                  <th>Year</th>
                  <th>Grade</th>
                  <th>Primary</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((cat) => (
                  <tr key={cat.id}>
                    <td>{cat.qualification_name}</td>
                    <td>{cat.institution_name}</td>
                    <td>{cat.field_of_study || "—"}</td>
                    <td>{cat.year_of_completion ?? "—"}</td>
                    <td>{cat.grade_or_division || "—"}</td>
                    <td>{cat.is_primary ? "Yes" : "—"}</td>
                    <td>
                      <div className="vf-row-actions">
                        <Button variant="outline" onClick={() => beginEdit(cat)}>Edit</Button>
                        <Button variant="outline" tone="danger" disabled={save.isPending} onClick={() => remove.mutate(cat.id)}>Remove</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(query.data ?? []).length === 0 && (
                  <tr><td colSpan={7}>No qualifications found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
