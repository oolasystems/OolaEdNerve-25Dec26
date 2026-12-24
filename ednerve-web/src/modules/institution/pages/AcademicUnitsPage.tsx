import { useCallback, useMemo, useState } from "react";
import {
  GraduationCap,
  Library,
  Network,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { institutionService } from "../../../shared/services/institution-service";
import BulkDataPanel from "../../../shared/bulk-data/BulkDataPanel";
import { ACADEMIC_UNIT_TYPES } from "../../../shared/types/institution";
import type {
  AcademicUnit,
  AcademicUnitType,
  AcademicUnitStatus,
  Faculty,
  School,
} from "../../../shared/types/institution";

import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";

import {
  OolaDataTable,
  OolaSearch,
  OolaBadge,
  OolaAlert,
  OolaModal,
  OolaFormField,
  OolaInput,
  OolaTabs,
} from "../../../components";
import type { OolaDataTableColumn } from "../../../components";
import { Button } from "../../../shared/ui";

type Tab = "faculties" | "schools" | "units";

const emptyFaculty = {
  code: "",
  name: "",
  status: "active" as AcademicUnitStatus,
};
const emptySchool = {
  code: "",
  name: "",
  faculty_id: "" as string | number,
  status: "active" as AcademicUnitStatus,
};
const EMPTY_LIST: never[] = [];

const emptyUnit = {
  code: "",
  name: "",
  unit_type: "department" as AcademicUnitType,
  faculty_id: "" as string | number,
  school_id: "" as string | number,
  status: "active" as AcademicUnitStatus,
};

const AcademicUnitsPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManage = isInstitutionAdmin(user);

  const invalidateHierarchy = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["institution", "faculties"] }),
      queryClient.invalidateQueries({ queryKey: ["institution", "schools"] }),
      queryClient.invalidateQueries({
        queryKey: ["institution", "academic-units"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["academic", "academic-units"],
      }),
      queryClient.invalidateQueries({ queryKey: ["academic", "programmes"] }),
    ]);

  const [tab, setTab] = useState<Tab>("faculties");
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  const facultiesQuery = useQuery({
    queryKey: ["institution", "faculties"],
    queryFn: () => institutionService.getFaculties(),
  });
  const schoolsQuery = useQuery({
    queryKey: ["institution", "schools"],
    queryFn: () => institutionService.getSchools(),
  });
  const unitsQuery = useQuery({
    queryKey: ["institution", "academic-units"],
    queryFn: () => institutionService.getAcademicUnits(),
  });

  const faculties = facultiesQuery.data?.faculties ?? EMPTY_LIST;
  const schools = schoolsQuery.data?.schools ?? EMPTY_LIST;
  const units = unitsQuery.data?.academic_units ?? EMPTY_LIST;

  const filterList = useCallback(
    <T extends { name: string; code: string }>(rows: T[]) => {
      const term = debouncedSearch.toLowerCase();
      return rows.filter(
        (row) =>
          !term ||
          row.name.toLowerCase().includes(term) ||
          row.code.toLowerCase().includes(term),
      );
    },
    [debouncedSearch],
  );

  const filteredFaculties = useMemo(
    () => filterList(faculties),
    [faculties, filterList],
  );
  const filteredSchools = useMemo(
    () => filterList(schools),
    [schools, filterList],
  );
  const filteredUnits = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return units.filter((unit) => {
      if (!term) return true;
      const searchable = [
        unit.name,
        unit.code,
        unit.unit_type,
        unit.school?.name ?? "",
        unit.school?.code ?? "",
        unit.school?.faculty?.name ?? "",
        unit.faculty?.name ?? "",
      ];
      return searchable.some((value) => value.toLowerCase().includes(term));
    });
  }, [units, debouncedSearch]);

  // ---------- Modal state for the three entity types ----------
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<Tab>("faculties");

  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);
  const [facultyForm, setFacultyForm] = useState(emptyFaculty);
  const [facultyError, setFacultyError] = useState("");

  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [schoolForm, setSchoolForm] = useState(emptySchool);
  const [schoolError, setSchoolError] = useState("");

  const [editingUnit, setEditingUnit] = useState<AcademicUnit | null>(null);
  const [unitForm, setUnitForm] = useState(emptyUnit);
  const [unitError, setUnitError] = useState("");

  const setFormError = (value: string) => {
    if (modalMode === "faculties") setFacultyError(value);
    else if (modalMode === "schools") setSchoolError(value);
    else setUnitError(value);
  };

  // ----- Save mutations -----
  const facultySave = useMutation({
    mutationFn: async () => {
      const payload = {
        code: facultyForm.code.trim(),
        name: facultyForm.name.trim(),
        status: facultyForm.status,
      };
      if (editingFaculty) {
        return institutionService.updateFaculty(editingFaculty.id, payload);
      }
      return institutionService.createFaculty(payload);
    },
    onSuccess: async () => {
      await invalidateHierarchy();
      toast.success(editingFaculty ? "Faculty updated." : "Faculty created.");
      setModalOpen(false);
    },
    onError: (error) =>
      setFacultyError(getApiErrorMessage(error, "Unable to save faculty.")),
  });

  const schoolSave = useMutation({
    mutationFn: async () => {
      const payload = {
        code: schoolForm.code.trim(),
        name: schoolForm.name.trim(),
        faculty_id:
          schoolForm.faculty_id === "" ? null : Number(schoolForm.faculty_id),
        status: schoolForm.status,
      };
      if (editingSchool) {
        return institutionService.updateSchool(editingSchool.id, payload);
      }
      return institutionService.createSchool(payload);
    },
    onSuccess: async () => {
      await invalidateHierarchy();
      toast.success(editingSchool ? "School updated." : "School created.");
      setModalOpen(false);
    },
    onError: (error) =>
      setSchoolError(getApiErrorMessage(error, "Unable to save school.")),
  });

  const unitSave = useMutation({
    mutationFn: async () => {
      const payload = {
        code: unitForm.code.trim(),
        name: unitForm.name.trim(),
        unit_type: unitForm.unit_type,
        faculty_id:
          unitForm.faculty_id === "" ? null : Number(unitForm.faculty_id),
        school_id:
          unitForm.school_id === "" ? null : Number(unitForm.school_id),
        status: unitForm.status,
      };
      if (editingUnit) {
        return institutionService.updateAcademicUnit(editingUnit.id, payload);
      }
      return institutionService.createAcademicUnit(payload);
    },
    onSuccess: async () => {
      await invalidateHierarchy();
      toast.success(
        editingUnit ? "Academic unit updated." : "Academic unit created.",
      );
      setModalOpen(false);
    },
    onError: (error) =>
      setUnitError(getApiErrorMessage(error, "Unable to save academic unit.")),
  });

  const deactivateMutation = useMutation({
    mutationFn: async ({ kind, id }: { kind: Tab; id: number }) => {
      if (kind === "faculties") return institutionService.deactivateFaculty(id);
      if (kind === "schools") return institutionService.deactivateSchool(id);
      return institutionService.deactivateAcademicUnit(id);
    },
    onSuccess: async () => {
      await invalidateHierarchy();
      toast.success("Deactivated.");
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Unable to deactivate.")),
  });

  const openCreateModal = (mode: Tab) => {
    setModalMode(mode);
    setModalOpen(true);
    setFormError("");
    if (mode === "faculties") {
      setEditingFaculty(null);
      setFacultyForm(emptyFaculty);
    }
    if (mode === "schools") {
      setEditingSchool(null);
      setSchoolForm(emptySchool);
    }
    if (mode === "units") {
      setEditingUnit(null);
      setUnitForm(emptyUnit);
    }
  };

  const openEditModal = (
    mode: Tab,
    entity: Faculty | School | AcademicUnit,
  ) => {
    setModalMode(mode);
    setModalOpen(true);
    setFormError("");
    if (mode === "faculties") {
      const f = entity as Faculty;
      setEditingFaculty(f);
      setFacultyForm({ code: f.code, name: f.name, status: f.status });
    }
    if (mode === "schools") {
      const s = entity as School;
      setEditingSchool(s);
      setSchoolForm({
        code: s.code,
        name: s.name,
        faculty_id: s.faculty_id ?? "",
        status: s.status,
      });
    }
    if (mode === "units") {
      const u = entity as AcademicUnit;
      setEditingUnit(u);
      setUnitForm({
        code: u.code,
        name: u.name,
        unit_type: u.unit_type,
        faculty_id: u.faculty_id ?? "",
        school_id: u.school_id ?? "",
        status: u.status,
      });
    }
  };

  const handleSave = () => {
    if (modalMode === "faculties") {
      if (!facultyForm.code.trim()) {
        setFacultyError("Code is required.");
        return;
      }
      if (!facultyForm.name.trim()) {
        setFacultyError("Name is required.");
        return;
      }
      facultySave.mutate();
    } else if (modalMode === "schools") {
      if (!schoolForm.code.trim()) {
        setSchoolError("Code is required.");
        return;
      }
      if (!schoolForm.name.trim()) {
        setSchoolError("Name is required.");
        return;
      }
      schoolSave.mutate();
    } else {
      if (!unitForm.code.trim()) {
        setUnitError("Code is required.");
        return;
      }
      if (!unitForm.name.trim()) {
        setUnitError("Name is required.");
        return;
      }
      unitSave.mutate();
    }
  };

  const allQueries = [facultiesQuery, schoolsQuery, unitsQuery];
  const isLoading = allQueries.some((q) => q.isLoading);
  const isError = allQueries.some((q) => q.isError);

  if (isError) {
    return (
      <OolaAlert variant="error" className="institution-directory-error">
        Unable to load academic hierarchy. Please try again.
        <button
          type="button"
          onClick={() => allQueries.forEach((q) => void q.refetch())}
        >
          Retry
        </button>
      </OolaAlert>
    );
  }

  // ----- Columns -----
  const facultyColumns: OolaDataTableColumn<Faculty>[] = [
    {
      key: "faculty",
      header: "Faculty",
      render: (f) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <Library size={16} />
          </div>
          <div>
            <strong>{f.name}</strong>
            <span className="institution-mono">{f.code}</span>
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Level",
      render: () => <OolaBadge variant="info">Faculty</OolaBadge>,
    },
    {
      key: "status",
      header: "Status",
      render: (f) => (
        <OolaBadge variant={f.status === "active" ? "success" : "neutral"}>
          {f.status}
        </OolaBadge>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            render: (f: Faculty) => (
              <span className="institution-row-actions">
                <button
                  type="button"
                  className="institution-icon-button"
                  title="Edit faculty"
                  aria-label={`Edit ${f.name}`}
                  onClick={() => openEditModal("faculties", f)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="institution-icon-button danger"
                  title="Deactivate faculty"
                  aria-label={`Deactivate ${f.name}`}
                  disabled={f.status === "inactive"}
                  onClick={() =>
                    deactivateMutation.mutate({ kind: "faculties", id: f.id })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </span>
            ),
          } as OolaDataTableColumn<Faculty>,
        ]
      : []),
  ];

  const schoolColumns: OolaDataTableColumn<School>[] = [
    {
      key: "school",
      header: "School",
      render: (s) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <GraduationCap size={16} />
          </div>
          <div>
            <strong>{s.name}</strong>
            <span className="institution-mono">{s.code}</span>
          </div>
        </div>
      ),
    },
    {
      key: "parent",
      header: "Faculty",
      render: (s) =>
        s.faculty ? (
          <span className="institution-mono">{s.faculty.name}</span>
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (s) => (
        <OolaBadge variant={s.status === "active" ? "success" : "neutral"}>
          {s.status}
        </OolaBadge>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            render: (s: School) => (
              <span className="institution-row-actions">
                <button
                  type="button"
                  className="institution-icon-button"
                  title="Edit school"
                  aria-label={`Edit ${s.name}`}
                  onClick={() => openEditModal("schools", s)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="institution-icon-button danger"
                  title="Deactivate school"
                  aria-label={`Deactivate ${s.name}`}
                  disabled={s.status === "inactive"}
                  onClick={() =>
                    deactivateMutation.mutate({ kind: "schools", id: s.id })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </span>
            ),
          } as OolaDataTableColumn<School>,
        ]
      : []),
  ];

  const unitColumns: OolaDataTableColumn<AcademicUnit>[] = [
    {
      key: "unit",
      header: "Department / Unit",
      render: (u) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <Network size={16} />
          </div>
          <div>
            <strong>{u.name}</strong>
            <span className="institution-mono">{u.code}</span>
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (u) => (
        <OolaBadge variant="info">
          {ACADEMIC_UNIT_TYPES.find((type) => type.value === u.unit_type)
            ?.label ?? u.unit_type}
        </OolaBadge>
      ),
    },
    {
      key: "parent",
      header: "Faculty / School",
      render: (u) => {
        const facultyName = u.school?.faculty?.name ?? u.faculty?.name;
        const schoolName = u.school?.name;
        if (!facultyName && !schoolName) return "Directly under institution";
        return (
          <span className="academic-unit-parent-path">
            {facultyName && <span>{facultyName}</span>}
            {facultyName && schoolName && <span aria-hidden="true"> / </span>}
            {schoolName && <strong>{schoolName}</strong>}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <OolaBadge variant={u.status === "active" ? "success" : "neutral"}>
          {u.status}
        </OolaBadge>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            render: (u: AcademicUnit) => (
              <span className="institution-row-actions">
                <button
                  type="button"
                  className="institution-icon-button"
                  title="Edit department or unit"
                  aria-label={`Edit ${u.name}`}
                  onClick={() => openEditModal("units", u)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  type="button"
                  className="institution-icon-button danger"
                  title="Deactivate department or unit"
                  aria-label={`Deactivate ${u.name}`}
                  disabled={u.status === "inactive"}
                  onClick={() =>
                    deactivateMutation.mutate({ kind: "units", id: u.id })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </span>
            ),
          } as OolaDataTableColumn<AcademicUnit>,
        ]
      : []),
  ];

  return (
    <>
      <p className="academic-unit-hierarchy-note">
        Academic hierarchy:{" "}
        <strong>
          Institution → Faculty → School → Department / Academic Unit
        </strong>
        . Institutions may omit an intermediate level where their approved
        organisational structure does not use it.
      </p>

      <BulkDataPanel
        resource={
          tab === "faculties"
            ? "faculties"
            : tab === "schools"
              ? "schools"
              : "academic_units"
        }
        title={`${tab === "faculties" ? "Faculties" : tab === "schools" ? "Schools" : "Departments / Academic Units"} — Bulk Data`}
        onImported={invalidateHierarchy}
      />
      <div className="academic-unit-toolbar">
        <OolaTabs
          ariaLabel="Academic hierarchy level"
          variant="underline"
          value={tab}
          onChange={(value) => setTab(value as Tab)}
          className="academic-unit-tabs-nav"
          tabs={[
            { id: "faculties", label: `Faculties (${filteredFaculties.length})` },
            { id: "schools", label: `Schools (${filteredSchools.length})` },
            { id: "units", label: `Departments & Units (${filteredUnits.length})` },
          ]}
        />

        <div className="academic-unit-search">
          <OolaSearch
            placeholder="Search by code or name..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            aria-label="Search academic hierarchy"
          />
        </div>

        {canManage && (
          <Button type="button" onClick={() => openCreateModal(tab)}>
            <Plus size={16} />
            Add{" "}
            {tab === "faculties"
              ? "Faculty"
              : tab === "schools"
                ? "School"
                : "Department / Unit"}
          </Button>
        )}
      </div>

      {tab === "faculties" && (
        <OolaDataTable<Faculty>
          columns={facultyColumns}
          data={filteredFaculties}
          getRowKey={(row) => row.id}
          loading={isLoading}
          error={null}
          emptyMessage={
            debouncedSearch
              ? "No faculties match your search."
              : "No faculties yet."
          }
        />
      )}

      {tab === "schools" && (
        <OolaDataTable<School>
          columns={schoolColumns}
          data={filteredSchools}
          getRowKey={(row) => row.id}
          loading={isLoading}
          error={null}
          emptyMessage={
            debouncedSearch
              ? "No schools match your search."
              : "No schools have been configured yet."
          }
        />
      )}

      {tab === "units" && (
        <OolaDataTable<AcademicUnit>
          columns={unitColumns}
          data={filteredUnits}
          getRowKey={(row) => row.id}
          loading={isLoading}
          error={null}
          emptyMessage={
            debouncedSearch
              ? "No departments or units match your search."
              : "No departments or academic units have been configured yet."
          }
        />
      )}

      <OolaModal
        open={modalOpen}
        title={
          modalMode === "faculties"
            ? editingFaculty
              ? "Edit Faculty"
              : "Add Faculty"
            : modalMode === "schools"
              ? editingSchool
                ? "Edit School"
                : "Add School"
              : editingUnit
                ? "Edit Department / Unit"
                : "Add Department / Unit"
        }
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
              disabled={
                facultySave.isPending ||
                schoolSave.isPending ||
                unitSave.isPending
              }
            >
              Save
            </Button>
          </>
        }
      >
        {modalMode === "faculties" && (
          <>
            {facultyError && (
              <div className="institution-form-alert" role="alert">
                {facultyError}
              </div>
            )}
            <OolaFormField label="Code" htmlFor="fac-code" required>
              <OolaInput
                id="fac-code"
                value={facultyForm.code}
                onChange={(e) =>
                  setFacultyForm((c) => ({ ...c, code: e.target.value }))
                }
                placeholder="ENG"
              />
            </OolaFormField>
            <OolaFormField label="Name" htmlFor="fac-name" required>
              <OolaInput
                id="fac-name"
                value={facultyForm.name}
                onChange={(e) =>
                  setFacultyForm((c) => ({ ...c, name: e.target.value }))
                }
                placeholder="Engineering"
              />
            </OolaFormField>
            <OolaFormField label="Status" htmlFor="fac-status">
              <select
                id="fac-status"
                className="filter-select"
                value={facultyForm.status}
                onChange={(e) =>
                  setFacultyForm((c) => ({
                    ...c,
                    status: e.target.value as AcademicUnitStatus,
                  }))
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </OolaFormField>
          </>
        )}

        {modalMode === "schools" && (
          <>
            {schoolError && (
              <div className="institution-form-alert" role="alert">
                {schoolError}
              </div>
            )}
            <OolaFormField label="Faculty" htmlFor="sch-fac">
              <select
                id="sch-fac"
                className="filter-select"
                value={schoolForm.faculty_id}
                onChange={(e) =>
                  setSchoolForm((c) => ({ ...c, faculty_id: e.target.value }))
                }
              >
                <option value="">None / Directly under institution</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.code} — {f.name}
                  </option>
                ))}
              </select>
            </OolaFormField>
            <OolaFormField label="Code" htmlFor="sch-code" required>
              <OolaInput
                id="sch-code"
                value={schoolForm.code}
                onChange={(e) =>
                  setSchoolForm((c) => ({ ...c, code: e.target.value }))
                }
                placeholder="SOT"
              />
            </OolaFormField>
            <OolaFormField label="Name" htmlFor="sch-name" required>
              <OolaInput
                id="sch-name"
                value={schoolForm.name}
                onChange={(e) =>
                  setSchoolForm((c) => ({ ...c, name: e.target.value }))
                }
                placeholder="School of Technology"
              />
            </OolaFormField>
            <OolaFormField label="Status" htmlFor="sch-status">
              <select
                id="sch-status"
                className="filter-select"
                value={schoolForm.status}
                onChange={(e) =>
                  setSchoolForm((c) => ({
                    ...c,
                    status: e.target.value as AcademicUnitStatus,
                  }))
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </OolaFormField>
          </>
        )}

        {modalMode === "units" && (
          <>
            {unitError && (
              <div className="institution-form-alert" role="alert">
                {unitError}
              </div>
            )}
            <div className="institution-form-grid">
              <OolaFormField label="School" htmlFor="unit-school">
                <select
                  id="unit-school"
                  className="filter-select"
                  value={unitForm.school_id}
                  onChange={(e) =>
                    setUnitForm((c) => ({ ...c, school_id: e.target.value }))
                  }
                >
                  <option value="">None / no school tier</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </OolaFormField>
              <OolaFormField label="Faculty" htmlFor="unit-fac">
                <select
                  id="unit-fac"
                  className="filter-select"
                  value={unitForm.faculty_id}
                  onChange={(e) =>
                    setUnitForm((c) => ({ ...c, faculty_id: e.target.value }))
                  }
                >
                  <option value="">None / direct under institution</option>
                  {faculties.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} — {f.name}
                    </option>
                  ))}
                </select>
              </OolaFormField>
            </div>
            <OolaFormField label="Type" htmlFor="unit-type">
              <select
                id="unit-type"
                className="filter-select"
                value={unitForm.unit_type}
                onChange={(e) =>
                  setUnitForm((c) => ({
                    ...c,
                    unit_type: e.target.value as AcademicUnitType,
                  }))
                }
              >
                {ACADEMIC_UNIT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </OolaFormField>
            <div className="institution-form-grid">
              <OolaFormField label="Code" htmlFor="unit-code" required>
                <OolaInput
                  id="unit-code"
                  value={unitForm.code}
                  onChange={(e) =>
                    setUnitForm((c) => ({ ...c, code: e.target.value }))
                  }
                  placeholder="CSE"
                />
              </OolaFormField>
              <div />
            </div>
            <OolaFormField label="Name" htmlFor="unit-name" required>
              <OolaInput
                id="unit-name"
                value={unitForm.name}
                onChange={(e) =>
                  setUnitForm((c) => ({ ...c, name: e.target.value }))
                }
                placeholder="Department of Computer Science"
              />
            </OolaFormField>
            <OolaFormField label="Status" htmlFor="unit-status">
              <select
                id="unit-status"
                className="filter-select"
                value={unitForm.status}
                onChange={(e) =>
                  setUnitForm((c) => ({
                    ...c,
                    status: e.target.value as AcademicUnitStatus,
                  }))
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </OolaFormField>
          </>
        )}
      </OolaModal>
    </>
  );
};

export default AcademicUnitsPage;
