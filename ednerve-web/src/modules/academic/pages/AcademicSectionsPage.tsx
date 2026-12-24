import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutGrid,
  Plus,
  Pencil,
  Trash2,
  Search,
  WandSparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { academicService } from "../../../shared/services/academic-service";
import type { AcademicSection, AcademicStatus } from "../../../shared/types/academic";
import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { FilterSelect } from "../../../shared/crud";
import type { OolaDataTableColumn } from "../../../components";
import { Button, Modal, SearchInput } from "../../../shared/ui";
import { OolaAlert, OolaBadge, OolaFormField, OolaInput, OolaDataTable, OolaButton} from "../../../components";

const EMPTY_LIST: never[] = [];
const emptyForm = {
  academic_session_id: "" as string | number,
  programme_id: "" as string | number,
  semester: "",
  kind: "section" as "section" | "batch",
  code: "",
  name: "",
  capacity: "",
  status: "active" as AcademicStatus,
};
const emptyGeneration = {
  academic_session_id: "",
  programme_id: "",
  total_capacity: "",
  section_strength: "",
  kind: "section" as "section" | "batch",
  naming_convention: "alphabetical" as
    | "alphabetical"
    | "batch_numeric"
    | "batch_padded"
    | "custom_prefix",
  custom_prefix: "",
};

const AcademicSectionsPage = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const canManage = isInstitutionAdmin(user);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [open, setOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicSection | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [generation, setGeneration] = useState(emptyGeneration);
  const [err, setErr] = useState("");

  const sectionsQ = useQuery({
    queryKey: ["academic", "sections", statusFilter],
    queryFn: () =>
      academicService.getAcademicSections({
        status: statusFilter !== "all" ? statusFilter : undefined,
      }),
  });
  const sessionsQ = useQuery({
    queryKey: ["academic", "sessions"],
    queryFn: () => academicService.getSessions(),
  });
  const programmesQ = useQuery({
    queryKey: ["academic", "programmes"],
    queryFn: () => academicService.getProgrammes(),
  });
  const sections = sectionsQ.data?.sections ?? EMPTY_LIST;
  const filtered = useMemo(() => {
    const t = debounced.toLowerCase();
    return sections.filter(
      (s) =>
        !t ||
        s.code.toLowerCase().includes(t) ||
        s.name.toLowerCase().includes(t) ||
        (s.programme?.code ?? "").toLowerCase().includes(t),
    );
  }, [sections, debounced]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setErr("");
    setOpen(true);
  };
  const openEdit = (s: AcademicSection) => {
    setEditing(s);
    setForm({
      academic_session_id: s.academic_session_id ?? "",
      programme_id: s.programme_id ?? "",
      semester: s.semester?.toString() ?? "",
      kind: s.kind ?? "section",
      code: s.code,
      name: s.name,
      capacity: s.capacity?.toString() ?? "",
      status: s.status,
    });
    setErr("");
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        academic_session_id: Number(form.academic_session_id),
        programme_id: Number(form.programme_id),
        semester: form.semester ? Number(form.semester) : null,
        kind: form.kind,
        code: form.code.trim(),
        name: form.name.trim(),
        capacity: Number(form.capacity),
        status: form.status,
      };
      return editing
        ? academicService.updateAcademicSection(editing.id, payload)
        : academicService.createAcademicSection(payload);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["academic", "sections"] });
      toast.success(
        editing ? "Section/batch updated." : "Section/batch created.",
      );
      setOpen(false);
    },
    onError: (e) =>
      setErr(getApiErrorMessage(e, "Unable to save section/batch.")),
  });
  const generate = useMutation({
    mutationFn: () =>
      academicService.generateAcademicSections({
        academic_session_id: Number(generation.academic_session_id),
        programme_id: Number(generation.programme_id),
        total_capacity: Number(generation.total_capacity),
        section_strength: Number(generation.section_strength),
        semester: null,
        kind: generation.kind,
        naming_convention: generation.naming_convention,
        custom_prefix: generation.custom_prefix || undefined,
      }),
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: ["academic", "sections"] });
      toast.success(res.message);
      setGenerateOpen(false);
    },
    onError: (e) =>
      setErr(getApiErrorMessage(e, "Unable to generate sections/batches.")),
  });
  const allocate = useMutation({
    mutationFn: (payload: {
      academic_session_id: number;
      programme_id: number;
    }) => academicService.allocateSectionStudents(payload),
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: ["academic", "sections"] });
      toast.success(
        `${res.message} ${res.unallocated} student(s) remain unallocated.`,
      );
    },
    onError: (e) =>
      toast.error(getApiErrorMessage(e, "Unable to allocate students.")),
  });
  const del = useMutation({
    mutationFn: (s: AcademicSection) =>
      academicService.deleteAcademicSection(s.id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["academic", "sections"] });
      toast.success("Section/batch deleted.");
    },
    onError: (e) =>
      toast.error(getApiErrorMessage(e, "Unable to delete section/batch.")),
  });

  const columns: OolaDataTableColumn<AcademicSection>[] = [
    {
      key: "section",
      header: "Section / Batch",
      render: (s) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <LayoutGrid size={17} />
          </div>
          <div>
            <strong>
              {s.code} — {s.name}
            </strong>
            <span className="institution-mono">
              {s.programme?.code ?? "—"}{" "}
              {s.semester ? `· Sem ${s.semester}` : ""}{" "}
              {s.academic_session ? `· ${s.academic_session.code}` : ""} ·{" "}
              {s.kind ?? "section"}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "capacity",
      header: "Capacity",
      render: (s) => (
        <span>
          {s.students_count ?? 0} / {s.capacity ?? "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (s) => (
        <OolaBadge variant={s.status === "active" ? "success" : "warning"}>
          {s.status}
        </OolaBadge>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            render: (s: AcademicSection) => (
              <span className="institution-row-actions">
                <OolaButton
                  type="button"
                  className="institution-icon-button"
                  title="Edit"
                  onClick={() => openEdit(s)}
                >
                  <Pencil size={16} />
                </OolaButton>
                <OolaButton
                  type="button"
                  className="institution-icon-button danger"
                  title="Delete"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Delete this section/batch? Students must be reassigned first.",
                      )
                    )
                      del.mutate(s);
                  }}
                >
                  <Trash2 size={16} />
                </OolaButton>
              </span>
            ),
          } as OolaDataTableColumn<AcademicSection>,
        ]
      : []),
  ];

  if (sectionsQ.isError)
    return (
      <OolaAlert variant="error" className="institution-directory-error">
        Unable to load sections/batches.{" "}
        <OolaButton type="button" onClick={() => void sectionsQ.refetch()}>
          Retry
        </OolaButton>
      </OolaAlert>
    );
  return (
    <>
      <div className="institution-directory-toolbar">
        <SearchInput
          icon={Search}
          placeholder="Search section/batch..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search sections"
        />
        <FilterSelect
          aria-label="Filter status"
          value={statusFilter}
          onChange={setStatusFilter}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </FilterSelect>
        {canManage && (
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setGeneration(emptyGeneration);
                setErr("");
                setGenerateOpen(true);
              }}
            >
              <WandSparkles size={16} /> Generate Sections/Batches
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus size={16} /> Add One
            </Button>
          </>
        )}
      </div>
      <OolaDataTable<AcademicSection>
        columns={columns}
        data={filtered}
        getRowKey={(s) => s.id}
        loading={sectionsQ.isLoading}
        emptyMessage="No academic sections/batches yet."
      />
      {canManage && (
        <div
          className="institution-directory-toolbar"
          style={{ marginTop: 12 }}
        >
          <span className="institution-muted">
            Allocate currently unassigned students to available capacity.
          </span>
          <FilterSelect
            aria-label="Allocation programme"
            value={generation.programme_id}
            onChange={(v) => setGeneration((p) => ({ ...p, programme_id: v }))}
          >
            <option value="">Select programme...</option>
            {(programmesQ.data?.programmes ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            aria-label="Allocation session"
            value={generation.academic_session_id}
            onChange={(v) =>
              setGeneration((p) => ({ ...p, academic_session_id: v }))
            }
          >
            <option value="">Select session...</option>
            {(sessionsQ.data?.sessions ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </FilterSelect>
          <Button
            variant="secondary"
            disabled={
              !generation.programme_id ||
              !generation.academic_session_id ||
              allocate.isPending
            }
            onClick={() =>
              allocate.mutate({
                programme_id: Number(generation.programme_id),
                academic_session_id: Number(generation.academic_session_id),
              })
            }
          >
            <Users size={16} /> Allocate Students
          </Button>
        </div>
      )}

      <Modal
        open={generateOpen}
        title="Generate Sections / Batches"
        onClose={() => setGenerateOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setGenerateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={generate.isPending}
              onClick={() => {
                setErr("");
                if (
                  !generation.programme_id ||
                  !generation.academic_session_id ||
                  Number(generation.total_capacity) < 1 ||
                  Number(generation.section_strength) < 1
                ) {
                  setErr(
                    "Select programme and session, then enter valid total capacity and section strength.",
                  );
                  return;
                }
                if (
                  generation.naming_convention === "custom_prefix" &&
                  !generation.custom_prefix.trim()
                ) {
                  setErr("Enter a custom prefix.");
                  return;
                }
                generate.mutate();
              }}
            >
              {generate.isPending ? "Generating..." : "Preview & Generate"}
            </Button>
          </>
        }
      >
        {err && (
          <div className="institution-form-alert" role="alert">
            {err}
          </div>
        )}
        <div className="institution-form-grid">
          <OolaFormField label="Programme" htmlFor="gen-prog" required>
            <select
              id="gen-prog"
              className="filter-select"
              value={generation.programme_id}
              onChange={(e) =>
                setGeneration((p) => ({ ...p, programme_id: e.target.value }))
              }
            >
              <option value="">Select programme</option>
              {(programmesQ.data?.programmes ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </OolaFormField>
          <OolaFormField label="Academic session" htmlFor="gen-session" required>
            <select
              id="gen-session"
              className="filter-select"
              value={generation.academic_session_id}
              onChange={(e) =>
                setGeneration((p) => ({
                  ...p,
                  academic_session_id: e.target.value,
                }))
              }
            >
              <option value="">Select session</option>
              {(sessionsQ.data?.sessions ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </OolaFormField>
        </div>
        <div className="institution-form-grid">
          <OolaFormField label="Total capacity" htmlFor="gen-capacity" required>
            <OolaInput
              id="gen-capacity"
              type="number"
              min={1}
              value={generation.total_capacity}
              onChange={(e) =>
                setGeneration((p) => ({ ...p, total_capacity: e.target.value }))
              }
            />
          </OolaFormField>
          <OolaFormField
            label="Section / batch strength"
            htmlFor="gen-strength"
            required
          >
            <OolaInput
              id="gen-strength"
              type="number"
              min={1}
              value={generation.section_strength}
              onChange={(e) =>
                setGeneration((p) => ({
                  ...p,
                  section_strength: e.target.value,
                }))
              }
            />
          </OolaFormField>
        </div>
        <div className="institution-form-grid">
          <OolaFormField label="Type" htmlFor="gen-kind">
            <select
              id="gen-kind"
              className="filter-select"
              value={generation.kind}
              onChange={(e) =>
                setGeneration((p) => ({
                  ...p,
                  kind: e.target.value as "section" | "batch",
                }))
              }
            >
              <option value="section">Section</option>
              <option value="batch">Batch</option>
            </select>
          </OolaFormField>
          <OolaFormField label="Naming convention" htmlFor="gen-naming">
            <select
              id="gen-naming"
              className="filter-select"
              value={generation.naming_convention}
              onChange={(e) =>
                setGeneration((p) => ({
                  ...p,
                  naming_convention: e.target
                    .value as typeof generation.naming_convention,
                }))
              }
            >
              <option value="alphabetical">Section A, Section B...</option>
              <option value="batch_numeric">Batch 1, Batch 2...</option>
              <option value="batch_padded">Batch 01, Batch 02...</option>
              <option value="custom_prefix">Custom prefix</option>
            </select>
          </OolaFormField>
        </div>
        {generation.naming_convention === "custom_prefix" && (
          <OolaFormField label="Custom prefix" htmlFor="gen-prefix" required>
            <OolaInput
              id="gen-prefix"
              value={generation.custom_prefix}
              onChange={(e) =>
                setGeneration((p) => ({ ...p, custom_prefix: e.target.value }))
              }
              placeholder="e.g. CSE"
            />
          </OolaFormField>
        )}
        {Number(generation.total_capacity) > 0 &&
          Number(generation.section_strength) > 0 && (
            <OolaAlert variant="info">
              Will generate{" "}
              {Math.ceil(
                Number(generation.total_capacity) /
                  Number(generation.section_strength),
              )}{" "}
              {generation.kind}(s). Last {generation.kind} may have a smaller
              capacity. Existing auto-generated sections can only be regenerated
              before students are allocated; manual sections are preserved.
            </OolaAlert>
          )}
      </Modal>

      <Modal
        open={open}
        title={editing ? "Edit Section/Batch" : "Add Section/Batch"}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setErr("");
                if (
                  !form.code.trim() ||
                  !form.name.trim() ||
                  !form.programme_id ||
                  !form.academic_session_id ||
                  Number(form.capacity) < 1
                ) {
                  setErr(
                    "Programme, session, code, name and positive capacity are required.",
                  );
                  return;
                }
                save.mutate();
              }}
              disabled={save.isPending}
            >
              {save.isPending ? "Saving..." : "Save"}
            </Button>
          </>
        }
      >
        {err && (
          <div className="institution-form-alert" role="alert">
            {err}
          </div>
        )}
        {!editing && (
          <div className="institution-form-grid">
            <OolaFormField label="Programme" htmlFor="sec-prog" required>
              <select
                id="sec-prog"
                className="filter-select"
                value={form.programme_id}
                onChange={(e) =>
                  setForm((c) => ({ ...c, programme_id: e.target.value }))
                }
              >
                <option value="">Select programme</option>
                {(programmesQ.data?.programmes ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </OolaFormField>
            <OolaFormField label="Academic session" htmlFor="sec-session" required>
              <select
                id="sec-session"
                className="filter-select"
                value={form.academic_session_id}
                onChange={(e) =>
                  setForm((c) => ({
                    ...c,
                    academic_session_id: e.target.value,
                  }))
                }
              >
                <option value="">Select session</option>
                {(sessionsQ.data?.sessions ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </OolaFormField>
          </div>
        )}
        <div className="institution-form-grid">
          <OolaFormField label="Code" htmlFor="sec-code" required>
            <OolaInput
              id="sec-code"
              value={form.code}
              onChange={(e) => setForm((c) => ({ ...c, code: e.target.value }))}
              placeholder="A / B1"
            />
          </OolaFormField>
          <OolaFormField label="Name" htmlFor="sec-name" required>
            <OolaInput
              id="sec-name"
              value={form.name}
              onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
              placeholder="Section A"
            />
          </OolaFormField>
        </div>
        <div className="institution-form-grid">
          <OolaFormField label="Type" htmlFor="sec-kind">
            <select
              id="sec-kind"
              className="filter-select"
              value={form.kind}
              onChange={(e) =>
                setForm((c) => ({
                  ...c,
                  kind: e.target.value as "section" | "batch",
                }))
              }
            >
              <option value="section">Section</option>
              <option value="batch">Batch</option>
            </select>
          </OolaFormField>
          <OolaFormField label="Capacity" htmlFor="sec-cap" required>
            <OolaInput
              id="sec-cap"
              type="number"
              min={1}
              value={form.capacity}
              onChange={(e) =>
                setForm((c) => ({ ...c, capacity: e.target.value }))
              }
            />
          </OolaFormField>
        </div>
        <div className="institution-form-grid">
          <OolaFormField label="Semester (optional)" htmlFor="sec-sem">
            <OolaInput
              id="sec-sem"
              type="number"
              min={1}
              value={form.semester}
              onChange={(e) =>
                setForm((c) => ({ ...c, semester: e.target.value }))
              }
            />
          </OolaFormField>
          <OolaFormField label="Status" htmlFor="sec-status">
            <select
              id="sec-status"
              className="filter-select"
              value={form.status}
              onChange={(e) =>
                setForm((c) => ({
                  ...c,
                  status: e.target.value as AcademicStatus,
                }))
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </OolaFormField>
        </div>
      </Modal>
    </>
  );
};
export default AcademicSectionsPage;
