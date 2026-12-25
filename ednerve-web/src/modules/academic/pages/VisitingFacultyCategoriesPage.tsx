import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
  type VisitingFacultyCategory,
  type VisitingFacultyCategoryInput,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
  Badge,
} from "@/shared/ui";

export function VisitingFacultyCategoriesPage() {
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    category_code: "",
    name: "",
    description: "",
    base_honorarium_rate: "",
    ta_rate: "",
    da_rate: "",
    other_expense_rate: "",
    max_hours_per_week: "",
    max_hours_per_semester: "",
    is_active: true,
  });
  const [formError, setFormError] = useState("");

  const buildPayload = (): VisitingFacultyCategoryInput => ({
    category_code: form.category_code,
    name: form.name,
    description: form.description || null,
    base_honorarium_rate: form.base_honorarium_rate === "" ? null : Number(form.base_honorarium_rate),
    ta_rate: form.ta_rate === "" ? null : Number(form.ta_rate),
    da_rate: form.da_rate === "" ? null : Number(form.da_rate),
    other_expense_rate: form.other_expense_rate === "" ? null : Number(form.other_expense_rate),
    max_hours_per_week: form.max_hours_per_week === "" ? null : Number(form.max_hours_per_week),
    max_hours_per_semester: form.max_hours_per_semester === "" ? null : Number(form.max_hours_per_semester),
    is_active: form.is_active,
  });

  const query = useQuery({
    queryKey: ["visiting-faculty-categories"],
    queryFn: visitingFacultyService.listCategories,
  });

  const save = useMutation({
    mutationFn: () =>
      editingId
        ? visitingFacultyService.updateCategory(editingId, buildPayload())
        : visitingFacultyService.createCategory(buildPayload()),
    onSuccess: async () => {
      toast.success(editingId ? "Category updated." : "Category created.");
      setEditingId(null);
      setForm({ category_code: "", name: "", description: "", base_honorarium_rate: "", ta_rate: "", da_rate: "", other_expense_rate: "", max_hours_per_week: "", max_hours_per_semester: "", is_active: true });
      setFormError("");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-categories"] });
    },
    onError: (err: unknown) => setFormError(err instanceof Error ? err.message : "Unable to save category."),
  });

  const deleteCat = useMutation({
    mutationFn: (id: number) => visitingFacultyService.deleteCategory(id),
    onSuccess: async () => {
      toast.success("Category deleted.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-categories"] });
    },
  });

  const beginEdit = (cat: VisitingFacultyCategory) => {
    setEditingId(cat.id);
    setForm({
      category_code: cat.category_code,
      name: cat.name,
      description: cat.description ?? "",
      base_honorarium_rate: cat.base_honorarium_rate?.toString() ?? "",
      ta_rate: cat.ta_rate?.toString() ?? "",
      da_rate: cat.da_rate?.toString() ?? "",
      other_expense_rate: cat.other_expense_rate?.toString() ?? "",
      max_hours_per_week: cat.max_hours_per_week?.toString() ?? "",
      max_hours_per_semester: cat.max_hours_per_semester?.toString() ?? "",
      is_active: cat.is_active,
    });
    setFormError("");
  };

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <Button className="vf-button" onClick={() => {
          setEditingId(null);
          setForm({ category_code: "", name: "", description: "", base_honorarium_rate: "", ta_rate: "", da_rate: "", other_expense_rate: "", max_hours_per_week: "", max_hours_per_semester: "", is_active: true });
          setFormError("");
        }}>
          <span>Add category</span>
        </Button>
      </div>

      <Card className="vf-card">
        <h2>{editingId ? "Edit Category" : "Add Category"}</h2>
        {formError && <p className="vf-form-error">{formError}</p>}
        <div className="vf-form-grid">
          <label>
            <span>Category Code</span>
            <input value={form.category_code} onChange={(e) => setForm({ ...form, category_code: e.target.value })} placeholder="e.g., chb" />
          </label>
          <label>
            <span>Name</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Clock-Hour Basis" />
          </label>
          <label>
            <span>Description</span>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <label>
            <span>Base Honorarium Rate</span>
            <input type="number" value={form.base_honorarium_rate} onChange={(e) => setForm({ ...form, base_honorarium_rate: e.target.value })} />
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
            <span>Other Expense Rate</span>
            <input type="number" value={form.other_expense_rate} onChange={(e) => setForm({ ...form, other_expense_rate: e.target.value })} />
          </label>
          <label>
            <span>Max Hours / Week</span>
            <input type="number" value={form.max_hours_per_week} onChange={(e) => setForm({ ...form, max_hours_per_week: e.target.value })} />
          </label>
          <label>
            <span>Max Hours / Semester</span>
            <input type="number" value={form.max_hours_per_semester} onChange={(e) => setForm({ ...form, max_hours_per_semester: e.target.value })} />
          </label>
          <label className="vf-checkbox-label">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Active
          </label>
        </div>
        <div className="vf-actions">
          <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? "Saving…" : editingId ? "Update Category" : "Create Category"}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={() => { setEditingId(null); setFormError(""); }}>
              Cancel
            </Button>
          )}
        </div>
      </Card>

      <Card className="vf-card mt-4">
        <h2>Category List</h2>
        {query.isLoading ? (
          <p>Loading categories…</p>
        ) : query.isError ? (
          <p>Unable to load categories.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Honorarium/hr</th>
                  <th>Max Hrs/Wk</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data?.categories ?? []).map((cat) => (
                  <tr key={cat.id}>
                    <td>{cat.category_code}</td>
                    <td>{cat.name}</td>
                    <td>{cat.base_honorarium_rate?.toFixed(2) ?? "0.00"}</td>
                    <td>{cat.max_hours_per_week ?? "—"}</td>
                    <td><Badge tone={cat.is_active ? "success" : "danger"}>{cat.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td>
                      <div className="vf-row-actions">
                        <Button variant="outline" onClick={() => beginEdit(cat)}>Edit</Button>
                        <Button variant="outline" tone="danger" disabled={save.isPending} onClick={() => deleteCat.mutate(cat.id)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {(query.data?.categories?.length ?? 0) === 0 && (
                  <tr><td colSpan={6}>No categories found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
