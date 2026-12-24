import BulkDataPanel from "../../../shared/bulk-data/BulkDataPanel";
import { BookOpen, GitBranch, Layers, Pencil, Plus, Trash2, X, Check } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { academicService, academicStructureService } from "../../../shared/services/academic-service";
import type { Subject, SubjectType, AcademicStatus, SubjectComponent, SubjectComponentKind, SubjectPrerequisite, SubjectCategory } from "../../../shared/types/academic";

import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";

import { FilterSelect } from "../../../shared/crud";
import type { OolaDataTableColumn } from "../../../components";
import { Button, Modal, SearchInput } from "../../../shared/ui";
import { Search } from "lucide-react";
import { OolaAlert, OolaBadge, OolaFormField, OolaInput, OolaDataTable, OolaButton} from "../../../components";

const EMPTY_LIST: never[] = [];

const emptyForm = {
  code: "",
  name: "",
  credits: 3,
  subject_type: "theory" as SubjectType,
  status: "active" as AcademicStatus,
  subject_category_id: "" as string | number,
};

const AcademicSubjectsPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManage = isInstitutionAdmin(user);

  const [searchInput, setSearchInput] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  const subjectsQuery = useQuery({
    queryKey: ["academic", "subjects"],
    queryFn: () => academicService.getSubjects(),
  });

  const categoriesQuery = useQuery({
    queryKey: ["academic", "subject-categories"],
    queryFn: () => academicService.getSubjectCategories(),
  });
  const categories: SubjectCategory[] = categoriesQuery.data?.categories ?? EMPTY_LIST;

  const allSubjects = subjectsQuery.data?.subjects ?? EMPTY_LIST;

  const filteredSubjects = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return allSubjects.filter((subject) => {
      const matchesSearch =
        !term ||
        subject.code.toLowerCase().includes(term) ||
        subject.name.toLowerCase().includes(term);
      const matchesType =
        typeFilter === "all" || subject.subject_type === typeFilter;
      const matchesCategory =
        categoryFilter === "all" || String(subject.subject_category_id ?? "") === categoryFilter;
      return matchesSearch && matchesType && matchesCategory;
    });
  }, [allSubjects, debouncedSearch, typeFilter, categoryFilter]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ code: "", name: "", description: "" });
  const [categoryError, setCategoryError] = useState("");

  const createCategoryMutation = useMutation({
    mutationFn: () => academicService.createSubjectCategory({
      code: categoryForm.code.trim(),
      name: categoryForm.name.trim(),
      description: categoryForm.description.trim() || null,
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "subject-categories"] });
      toast.success("Subject category created.");
      setCategoryModalOpen(false);
      setCategoryForm({ code: "", name: "", description: "" });
    },
    onError: (error) => setCategoryError(getApiErrorMessage(error, "Unable to create subject category.")),
  });

  const openCreateModal = () => {
    setEditingSubject(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (subject: Subject) => {
    setEditingSubject(subject);
    setForm({
      code: subject.code,
      name: subject.name,
      credits: subject.credits,
      subject_type: subject.subject_type,
      status: subject.status,
      subject_category_id: subject.subject_category_id ?? "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        credits: Number(form.credits),
        subject_type: form.subject_type,
        subject_category_id: form.subject_category_id === "" ? null : Number(form.subject_category_id),
        status: form.status,
      };

      if (editingSubject) {
        return academicService.updateSubject(editingSubject.id, payload);
      }
      return academicService.createSubject(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "subjects"] });
      toast.success(editingSubject ? "Subject updated." : "Subject created.");
      setModalOpen(false);
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, "Unable to save the subject."));
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (subject: Subject) =>
      academicService.deactivateSubject(subject.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "subjects"] });
      toast.success("Subject deactivated.");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Unable to deactivate this subject."));
    },
  });

  // -------- Components & prerequisites modals (Phase A) --------
  const [componentsSubject, setComponentsSubject] = useState<Subject | null>(null);
  const [prereqSubject, setPrereqSubject] = useState<Subject | null>(null);

  const componentsQuery = useQuery({
    queryKey: ["academic", "components", componentsSubject?.id],
    queryFn: () => academicStructureService.getSubjectComponents(componentsSubject!.id),
    enabled: componentsSubject !== null,
  });
  const prereqsQuery = useQuery({
    queryKey: ["academic", "prerequisites", prereqSubject?.id],
    queryFn: () => academicStructureService.getSubjectPrerequisites(prereqSubject!.id),
    enabled: prereqSubject !== null,
  });

  const [componentForm, setComponentForm] = useState({
    kind: "theory" as SubjectComponentKind,
    credits: 0,
    hours_per_week: 0,
    max_marks: "" as string | number,
    position: 1,
  });
  const [prereqPickId, setPrereqPickId] = useState<number | null>(null);

  const emptyComponentForm = () => ({
    kind: "theory" as SubjectComponentKind,
    credits: 0,
    hours_per_week: 0,
    max_marks: "" as string | number,
    position: 1,
  });

  const upsertComponentMutation = useMutation({
    mutationFn: () =>
      academicStructureService.upsertSubjectComponent(componentsSubject!.id, {
        kind: componentForm.kind,
        credits: Number(componentForm.credits),
        hours_per_week: Number(componentForm.hours_per_week),
        max_marks: componentForm.max_marks === "" ? null : Number(componentForm.max_marks),
        position: Number(componentForm.position),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "components", componentsSubject?.id] });
      toast.success("Component saved.");
      setComponentForm(emptyComponentForm());
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Unable to save the component."));
    },
  });

  const removeComponentMutation = useMutation({
    mutationFn: (kind: string) =>
      academicStructureService.removeSubjectComponent(componentsSubject!.id, kind),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "components", componentsSubject?.id] });
      toast.success("Component removed.");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Unable to remove the component."));
    },
  });

  const addPrereqMutation = useMutation({
    mutationFn: (subjectId: number) =>
      academicStructureService.addPrerequisite(prereqSubject!.id, subjectId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "prerequisites", prereqSubject?.id] });
      toast.success("Prerequisite added.");
      setPrereqPickId(null);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Unable to add the prerequisite."));
    },
  });

  const removePrereqMutation = useMutation({
    mutationFn: (prerequisiteId: number) =>
      academicStructureService.removePrerequisite(prereqSubject!.id, prerequisiteId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "prerequisites", prereqSubject?.id] });
      toast.success("Prerequisite removed.");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Unable to remove the prerequisite."));
    },
  });

  const components: SubjectComponent[] = componentsQuery.data?.components ?? EMPTY_LIST;
  const prereqs: SubjectPrerequisite[] = prereqsQuery.data?.prerequisites ?? EMPTY_LIST;
  const availablePrereqs = allSubjects.filter(
    (s) =>
      prereqSubject !== null &&
      s.id !== prereqSubject.id &&
      !prereqs.some((p) => p.prerequisite.id === s.id)
  );

  const handleSave = () => {
    setFormError("");

    if (!form.code.trim()) {
      setFormError("Subject code is required.");
      return;
    }
    if (!form.name.trim()) {
      setFormError("Subject name is required.");
      return;
    }

    saveMutation.mutate();
  };

  const columns: OolaDataTableColumn<Subject>[] = [
    {
      key: "subject",
      header: "Subject",
      render: (subject) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <BookOpen size={17} />
          </div>
          <div>
            <strong>{subject.name}</strong>
            <span className="institution-mono">{subject.code}</span>
          </div>
        </div>
      ),
    },
    {
      key: "credits",
      header: "Credits",
      render: (subject) => (
        <span className="institution-mono">{subject.credits}</span>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (subject) => <OolaBadge variant="info">{subject.subject_type}</OolaBadge>,
    },
    {
      key: "category",
      header: "Course category",
      render: (subject) => <span>{subject.subject_category?.code ?? "—"}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (subject) => (
        <OolaBadge variant={subject.status === "active" ? "success" : "warning"}>
          {subject.status}
        </OolaBadge>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            render: (subject: Subject) => (
              <span className="institution-row-actions">
                <OolaButton
                  type="button"
                  className="institution-icon-button"
                  title="Theory/Practical components"
                  onClick={() => {
                    setComponentsSubject(subject);
                    setComponentForm(emptyComponentForm());
                  }}
                >
                  <Layers size={16} />
                </OolaButton>
                <OolaButton
                  type="button"
                  className="institution-icon-button"
                  title="Prerequisites"
                  onClick={() => {
                    setPrereqSubject(subject);
                    setPrereqPickId(null);
                  }}
                >
                  <GitBranch size={16} />
                </OolaButton>
                <OolaButton
                  type="button"
                  className="institution-icon-button"
                  title="Edit subject"
                  onClick={() => openEditModal(subject)}
                >
                  <Pencil size={16} />
                </OolaButton>
                <OolaButton
                  type="button"
                  className="institution-icon-button danger"
                  title="Deactivate subject"
                  disabled={subject.status === "inactive"}
                  onClick={() => deactivateMutation.mutate(subject)}
                >
                  <Trash2 size={16} />
                </OolaButton>
              </span>
            ),
          } as OolaDataTableColumn<Subject>,
        ]
      : []),
  ];

  return (
    <>
      {subjectsQuery.isError && (
        <OolaAlert variant="error" className="institution-directory-error">
          Unable to load subjects. Please try again.
          <OolaButton
            type="button"
            onClick={() => void subjectsQuery.refetch()}
          >
            Retry
          </OolaButton>
        </OolaAlert>
      )}

      <BulkDataPanel resource="subjects" title="Subject Master — Bulk Data" onImported={() => queryClient.invalidateQueries({ queryKey: ["academic", "subjects"] })} />
      <div className="institution-directory-toolbar">
        <SearchInput
          icon={Search}
          placeholder="Search subjects by code or name..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search subjects"
        />

        <FilterSelect
          aria-label="Filter by subject type"
          value={typeFilter}
          onChange={setTypeFilter}
        >
          <option value="all">All Subject Types</option>
          <option value="theory">Theory</option>
          <option value="practical">Practical</option>
        </FilterSelect>
        <FilterSelect aria-label="Filter by course category" value={categoryFilter} onChange={setCategoryFilter}>
          <option value="all">All Course Categories</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.code} — {category.name}</option>)}
        </FilterSelect>

        {canManage && (
          <>
            <Button type="button" variant="secondary" onClick={() => { setCategoryError(""); setCategoryModalOpen(true); }}>
              Manage Categories
            </Button>
            <Button type="button" onClick={openCreateModal}>
              <Plus size={16} />
              Add Subject
            </Button>
          </>
        )}
      </div>

      <OolaDataTable<Subject>
        columns={columns}
        data={filteredSubjects}
        getRowKey={(subject) => subject.id}
        loading={subjectsQuery.isLoading}
        error={
          subjectsQuery.isError ? "Subjects could not be loaded." : null
        }
        emptyMessage="No subjects yet. Add the first subject of a programme to get started."
      />

      <Modal
        open={componentsSubject !== null}
        title={componentsSubject ? `Components — ${componentsSubject.code} ${componentsSubject.name}` : "Components"}
        onClose={() => setComponentsSubject(null)}
        footer={
          <Button type="button" variant="secondary" onClick={() => setComponentsSubject(null)}>
            Close
          </Button>
        }
      >
        {componentsSubject && (
          <div className="institution-subject-components">
            <div className="institution-form-grid">
              <OolaFormField label="Component" htmlFor="component-kind">
                <select
                  id="component-kind"
                  className="filter-select"
                  value={componentForm.kind}
                  onChange={(event) =>
                    setComponentForm((c) => ({ ...c, kind: event.target.value as SubjectComponentKind }))
                  }
                >
                  <option value="theory">Theory</option>
                  <option value="practical">Practical</option>
                  <option value="tutorial">Tutorial</option>
                  <option value="experiential">Experiential Learning</option>
                </select>
              </OolaFormField>
              <OolaFormField label="Credits" htmlFor="component-credits">
                <OolaInput
                  id="component-credits"
                  type="number"
                  min={0}
                  max={30}
                  value={componentForm.credits}
                  onChange={(event) =>
                    setComponentForm((c) => ({ ...c, credits: Number(event.target.value) }))
                  }
                />
              </OolaFormField>
              <OolaFormField label="Hours/week" htmlFor="component-hours">
                <OolaInput
                  id="component-hours"
                  type="number"
                  min={0}
                  max={40}
                  value={componentForm.hours_per_week}
                  onChange={(event) =>
                    setComponentForm((c) => ({ ...c, hours_per_week: Number(event.target.value) }))
                  }
                />
              </OolaFormField>
              <OolaFormField label="Max marks" htmlFor="component-marks">
                <OolaInput
                  id="component-marks"
                  type="number"
                  min={0}
                  value={componentForm.max_marks}
                  onChange={(event) =>
                    setComponentForm((c) => ({ ...c, max_marks: event.target.value }))
                  }
                  placeholder="optional"
                />
              </OolaFormField>
            </div>
            <Button type="button" onClick={() => upsertComponentMutation.mutate()} disabled={upsertComponentMutation.isPending}>
              <Check size={14} /> Save component
            </Button>

            <table className="institution-mini-table">
              <thead>
                <tr><th>Kind</th><th>Credits</th><th>Hours/wk</th><th>Max marks</th><th></th></tr>
              </thead>
              <tbody>
                {components.map((component) => (
                  <tr key={component.id}>
                    <td><span className="institution-component-kind">{component.kind}</span></td>
                    <td>{component.credits}</td>
                    <td>{component.hours_per_week}</td>
                    <td>{component.max_marks ?? "—"}</td>
                    <td>
                      <OolaButton
                        type="button"
                        className="institution-icon-button"
                        title="Remove component"
                        onClick={() => removeComponentMutation.mutate(component.kind)}
                      >
                        <X size={16} />
                      </OolaButton>
                    </td>
                  </tr>
                ))}
                {components.length === 0 && (
                  <tr><td colSpan={5}>No components yet (subject is a single block).</td></tr>
                )}
              </tbody>
            </table>
            {componentsQuery.isError && <OolaAlert variant="error">Unable to load components.</OolaAlert>}
          </div>
        )}
      </Modal>

      <Modal
        open={prereqSubject !== null}
        title={prereqSubject ? `Prerequisites — ${prereqSubject.code} ${prereqSubject.name}` : "Prerequisites"}
        onClose={() => setPrereqSubject(null)}
        footer={
          <Button type="button" variant="secondary" onClick={() => setPrereqSubject(null)}>
            Close
          </Button>
        }
      >
        {prereqSubject && (
          <>
            <div className="institution-elective-attach">
              <select
                className="filter-select"
                value={prereqPickId ?? ""}
                onChange={(event) =>
                  setPrereqPickId(event.target.value ? Number(event.target.value) : null)
                }
                aria-label="Add prerequisite"
              >
                <option value="">Select a subject...</option>
                {availablePrereqs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                disabled={!prereqPickId || addPrereqMutation.isPending}
                onClick={() => prereqPickId && addPrereqMutation.mutate(prereqPickId)}
              >
                <Plus size={14} /> Add
              </Button>
            </div>
            <ul className="institution-elective-list">
              {prereqs.map((row) => (
                <li key={row.id}>
                  <span>
                    <strong>{row.prerequisite.code}</strong> — {row.prerequisite.name}
                  </span>
                  <OolaButton
                    type="button"
                    className="institution-icon-button"
                    title="Remove prerequisite"
                    onClick={() => removePrereqMutation.mutate(row.id)}
                  >
                    <X size={16} />
                  </OolaButton>
                </li>
              ))}
              {prereqs.length === 0 && <li>No prerequisites — this subject can be taken from day one.</li>}
            </ul>
            {prereqsQuery.isError && <OolaAlert variant="error">Unable to load prerequisites.</OolaAlert>}
          </>
        )}
      </Modal>

      <Modal
        open={modalOpen}
        title={editingSubject ? "Edit Subject" : "Add Subject"}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? "Saving..." : "Save subject"}
            </Button>
          </>
        }
      >
        {formError && (
          <div className="institution-form-alert" role="alert">
            {formError}
          </div>
        )}

        <div className="institution-form-grid">
          <OolaFormField label="Code" htmlFor="subject-code" required>
            <OolaInput
              id="subject-code"
              value={form.code}
              onChange={(event) =>
                setForm((current) => ({ ...current, code: event.target.value }))
              }
              placeholder="CS301"
            />
          </OolaFormField>

          <OolaFormField label="Credits" htmlFor="subject-credits">
            <OolaInput
              id="subject-credits"
              type="number"
              min={0}
              max={30}
              value={form.credits}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  credits: Number(event.target.value),
                }))
              }
            />
          </OolaFormField>
        </div>

        <OolaFormField label="Name" htmlFor="subject-name" required>
          <OolaInput
            id="subject-name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="Data Structures and Algorithms"
          />
        </OolaFormField>

        <OolaFormField label="Course category" htmlFor="subject-category">
          <select
            id="subject-category"
            className="filter-select"
            value={form.subject_category_id}
            onChange={(event) => setForm((current) => ({ ...current, subject_category_id: event.target.value }))}
          >
            <option value="">Uncategorised</option>
            {categories.filter((category) => category.status === "active").map((category) => (
              <option key={category.id} value={category.id}>{category.code} — {category.name}</option>
            ))}
          </select>
        </OolaFormField>

        <div className="institution-form-grid">
          <OolaFormField label="Type (legacy classification)" htmlFor="subject-type">
            <select
              id="subject-type"
              className="filter-select"
              value={form.subject_type}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  subject_type: event.target.value as SubjectType,
                }))
              }
            >
              <option value="theory">Theory</option>
              <option value="practical">Practical</option>
            </select>
          </OolaFormField>

          <OolaFormField label="Status" htmlFor="subject-status">
            <select
              id="subject-status"
              className="filter-select"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as AcademicStatus,
                }))
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </OolaFormField>
        </div>
      </Modal>
      <Modal
        open={categoryModalOpen}
        title="Create Subject Category"
        onClose={() => setCategoryModalOpen(false)}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setCategoryModalOpen(false)}>Close</Button>
            <Button type="button" disabled={createCategoryMutation.isPending} onClick={() => {
              setCategoryError("");
              if (!categoryForm.code.trim() || !categoryForm.name.trim()) {
                setCategoryError("Category code and name are required.");
                return;
              }
              createCategoryMutation.mutate();
            }}>{createCategoryMutation.isPending ? "Saving..." : "Create category"}</Button>
          </>
        }
      >
        {categoryError && <div className="institution-form-alert" role="alert">{categoryError}</div>}
        <OolaFormField label="Category code" htmlFor="category-code" required>
          <OolaInput id="category-code" value={categoryForm.code} onChange={(event) => setCategoryForm((v) => ({ ...v, code: event.target.value.toUpperCase() }))} placeholder="PCC" />
        </OolaFormField>
        <OolaFormField label="Category name" htmlFor="category-name" required>
          <OolaInput id="category-name" value={categoryForm.name} onChange={(event) => setCategoryForm((v) => ({ ...v, name: event.target.value }))} placeholder="Programme Core Course" />
        </OolaFormField>
        <OolaFormField label="Description" htmlFor="category-description">
          <OolaInput id="category-description" value={categoryForm.description} onChange={(event) => setCategoryForm((v) => ({ ...v, description: event.target.value }))} placeholder="Optional description" />
        </OolaFormField>
        <ul className="institution-elective-list">
          {categories.map((category) => <li key={category.id}><span><strong>{category.code}</strong> — {category.name} ({category.subjects_count ?? 0} subjects)</span><OolaBadge variant={category.status === "active" ? "success" : "warning"}>{category.status}</OolaBadge></li>)}
        </ul>
      </Modal>
    </>
  );
};

export default AcademicSubjectsPage;
