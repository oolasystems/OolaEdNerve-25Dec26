import BulkDataPanel from "../../../shared/bulk-data/BulkDataPanel";
import CurriculumPdfImporter from "../components/CurriculumPdfImporter";
import {
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  BookOpenCheck,
  Printer,
  Search,
  CalendarPlus,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { academicService } from "../../../shared/services/academic-service";
import type {
  AcademicUnit,
  Programme,
  ProgrammeLevel,
  AcademicStatus,
} from "../../../shared/types/academic";

import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { getApiErrorMessage } from "../../../shared/lib/api-error";

import { FilterSelect } from "../../../shared/crud";
import type { OolaDataTableColumn } from "../../../components";
import { Button, Modal, SearchInput } from "../../../shared/ui";
import { OolaAlert, OolaBadge, OolaFormField, OolaInput, OolaDataTable, OolaButton} from "../../../components";

const EMPTY_LIST: never[] = [];

const emptyForm = {
  code: "",
  name: "",
  academic_unit_id: "" as number | "",
  level: "UG" as ProgrammeLevel,
  duration_semesters: 8,
  status: "active" as AcademicStatus,
};

const getAcademicUnitLabel = (unit: AcademicUnit) =>
  unit.code ? `${unit.name} (${unit.code})` : unit.name;

const ProgrammesPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const canManage = isInstitutionAdmin(user);

  const [searchInput, setSearchInput] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  const programmesQuery = useQuery({
    queryKey: ["academic", "programmes"],
    queryFn: () => academicService.getProgrammes(),
  });

  const academicUnitsQuery = useQuery({
    queryKey: ["academic", "academic-units"],
    queryFn: () => academicService.getAcademicUnits(),
    enabled: canManage,
  });

  const allProgrammes = programmesQuery.data?.programmes ?? EMPTY_LIST;
  const academicUnits = academicUnitsQuery.data?.academic_units ?? EMPTY_LIST;

  const filteredProgrammes = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return allProgrammes.filter((programme) => {
      const matchesSearch =
        !term ||
        programme.code.toLowerCase().includes(term) ||
        programme.name.toLowerCase().includes(term) ||
        (programme.academic_unit?.name ?? "").toLowerCase().includes(term);
      const matchesLevel =
        levelFilter === "all" || programme.level === levelFilter;
      return matchesSearch && matchesLevel;
    });
  }, [allProgrammes, debouncedSearch, levelFilter]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProgramme, setEditingProgramme] = useState<Programme | null>(
    null,
  );
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");

  const openCreateModal = () => {
    setEditingProgramme(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (programme: Programme) => {
    setEditingProgramme(programme);
    setForm({
      code: programme.code,
      name: programme.name,
      academic_unit_id: programme.academic_unit_id ?? "",
      level: programme.level,
      duration_semesters: programme.duration_semesters,
      status: programme.status,
    });
    setFormError("");
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        academic_unit_id:
          form.academic_unit_id === "" ? null : Number(form.academic_unit_id),
        level: form.level,
        duration_semesters: Number(form.duration_semesters),
        status: form.status,
      };

      if (editingProgramme) {
        return academicService.updateProgramme(editingProgramme.id, payload);
      }
      return academicService.createProgramme(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["academic", "programmes"],
      });
      toast.success(
        editingProgramme ? "Programme updated." : "Programme created.",
      );
      setModalOpen(false);
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error, "Unable to save the programme."));
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (programme: Programme) =>
      academicService.deactivateProgramme(programme.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["academic", "programmes"],
      });
      toast.success("Programme deactivated.");
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "Unable to deactivate this programme."),
      );
    },
  });

  const handleSave = () => {
    setFormError("");

    if (!form.code.trim()) {
      setFormError("Programme code is required.");
      return;
    }
    if (!form.name.trim()) {
      setFormError("Programme name is required.");
      return;
    }
    if (
      !Number.isFinite(Number(form.duration_semesters)) ||
      Number(form.duration_semesters) < 1 ||
      Number(form.duration_semesters) > 20
    ) {
      setFormError("Duration must be between 1 and 20 semesters.");
      return;
    }
    if (
      form.academic_unit_id !== "" &&
      !academicUnits.some((unit) => unit.id === Number(form.academic_unit_id))
    ) {
      setFormError("Please select a valid academic unit.");
      return;
    }

    saveMutation.mutate();
  };

  const columns: OolaDataTableColumn<Programme>[] = [
    {
      key: "programme",
      header: "Programme",
      render: (programme) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <GraduationCap size={17} />
          </div>
          <div>
            <strong>{programme.name}</strong>
            <span className="institution-mono">
              {programme.code} | {programme.level} |{" Duration: "}
              {programme.duration_semesters} semesters{" "}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "academic_unit",
      header: "Department",
      render: (programme) =>
        programme.academic_unit ? (
          <span className="academic-programme-department">
            <strong>{programme.academic_unit.name}</strong>
            <small>{programme.academic_unit.code}</small>
          </span>
        ) : (
          <span className="institution-muted">Not assigned</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (programme) => (
        <OolaBadge variant={programme.status === "active" ? "success" : "warning"}>
          {programme.status}
        </OolaBadge>
      ),
    },
    {
      key: "admission_intake",
      header: "Admission Intake",
      render: (programme) => {
        const intakes = programme.admission_intakes ?? [];

        const today = new Date();
        const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

        const current =
          intakes.find(
            (intake) =>
              intake.status === "open" &&
              intake.open_date !== null &&
              intake.open_date <= todayKey &&
              (intake.close_date === null || intake.close_date >= todayKey),
          ) ??
          intakes.find(
            (intake) =>
              intake.status === "open" &&
              intake.open_date !== null &&
              intake.open_date > todayKey,
          ) ??
          intakes[0];

        const isFull = current ? current.seats_remaining <= 0 : false;

        const isScheduled =
          current?.status === "open" &&
          current.open_date !== null &&
          current.open_date > todayKey;

        const isExpired =
          current?.status === "open" &&
          current.close_date !== null &&
          current.close_date < todayKey;

        const isOpen = current?.status === "open" && !isScheduled && !isExpired;

        const label = isFull
          ? "Full"
          : isScheduled
            ? "Scheduled"
            : isExpired
              ? "Expired"
              : isOpen
                ? "Open"
                : "Closed";

        return (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 8,
              minWidth: 155,
            }}
          >
            {current ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <OolaBadge
                  variant={
                    isFull || isExpired
                      ? "danger"
                      : isOpen
                        ? "success"
                        : "warning"
                  }
                >
                  {label}
                </OolaBadge>

                <small
                  style={{
                    color: "var(--text-muted, #94a3b8)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {current.seats_remaining}/{current.seat_capacity} seats
                </small>
              </div>
            ) : (
              <OolaBadge variant="warning">Not configured</OolaBadge>
            )}

            <OolaButton
              type="button"
              className="workspace-action-button academic-programme-manage-button academic-programme-manage-button--intake"
              onClick={() => navigate("/institution/admissions/intakes")}
            >
              <CalendarPlus size={14} />
              Manage Intake
            </OolaButton>
          </div>
        );
      },
    },
    {
      key: "courses",
      header: "Academic Structure",
      render: (programme) => (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 7,
            minWidth: 145,
          }}
        >
          <OolaButton
            type="button"
            className="workspace-action-button academic-programme-manage-button academic-programme-manage-button--subjects"
            onClick={() =>
              navigate(
                `/institution/academic/programmes/${programme.id}/subjects`,
              )
            }
          >
            <BookOpenCheck size={15} />
            Manage Subjects
          </OolaButton>

          <OolaButton
            type="button"
            className="workspace-action-button academic-programme-manage-button academic-programme-manage-button--print"
            onClick={() =>
              navigate(
                `/institution/academic/programmes/${programme.id}/course-structure`,
              )
            }
          >
            <Printer size={15} />
            Print Structure
          </OolaButton>
        </div>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "Actions",
            render: (programme: Programme) => (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <OolaButton
                  type="button"
                  className="institution-icon-button institution-icon-button--edit"
                  title="Edit programme"
                  aria-label={`Edit ${programme.name}`}
                  onClick={() => openEditModal(programme)}
                >
                  <Pencil size={16} />
                </OolaButton>

                <OolaButton
                  type="button"
                  className="institution-icon-button danger"
                  title="Deactivate programme"
                  aria-label={`Deactivate ${programme.name}`}
                  disabled={programme.status === "inactive"}
                  onClick={() => deactivateMutation.mutate(programme)}
                >
                  <Trash2 size={16} />
                </OolaButton>
              </div>
            ),
          } as OolaDataTableColumn<Programme>,
        ]
      : []),
  ];

  return (
    <>
      {programmesQuery.isError && (
        <OolaAlert variant="error" className="institution-directory-error">
          Unable to load programmes. Please try again.
          <OolaButton type="button" onClick={() => void programmesQuery.refetch()}>
            Retry
          </OolaButton>
        </OolaAlert>
      )}

      {academicUnitsQuery.isError && canManage && (
        <OolaAlert variant="error" className="institution-directory-error">
          Unable to load academic units. Please retry before assigning a
          department.
          <OolaButton
            type="button"
            onClick={() => void academicUnitsQuery.refetch()}
          >
            Retry
          </OolaButton>
        </OolaAlert>
      )}

      <BulkDataPanel
        resource="programmes"
        title="Programmes — Bulk Data"
        enablePdf
        resourceOptions={[
          { key: "programmes", label: "Programme Master" },
          { key: "programme_course_structures", label: "Programme Course Structures", supportsPdf: true },
        ]}
        programmeOptions={allProgrammes}
        pdfImportContent={(file, programmeIds, registerAnalyse) => (
          <CurriculumPdfImporter
            key={`${file?.name ?? "no-file"}:${file?.size ?? 0}:${file?.lastModified ?? 0}:${[...programmeIds].sort((a, b) => a - b).join(",")}`}
            file={file}
            programmeIds={programmeIds}
            registerAnalyse={registerAnalyse}
            semesterLimit={
              programmeIds.length
                ? Math.min(
                    ...allProgrammes
                      .filter((programme) => programmeIds.includes(programme.id))
                      .map((programme) => programme.duration_semesters),
                  )
                : 20
            }
            onImported={() => void queryClient.invalidateQueries({ queryKey: ["academic", "programmes"] })}
          />
        )}
        onImported={() => void queryClient.invalidateQueries({ queryKey: ["academic", "programmes"] })}
      />
      <div className="institution-directory-toolbar">
        <SearchInput
          icon={Search}
          placeholder="Search programmes by code, name or department..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search programmes"
        />

        <FilterSelect
          aria-label="Filter by level"
          value={levelFilter}
          onChange={setLevelFilter}
        >
          <option value="all">All Levels</option>
          <option value="UG">Undergraduate (UG)</option>
          <option value="PG">Postgraduate (PG)</option>
          <option value="PHD">Doctoral (PHD)</option>
        </FilterSelect>

        {canManage && (
          <Button
            type="button"
            onClick={openCreateModal}
            disabled={
              academicUnitsQuery.isLoading || academicUnitsQuery.isError
            }
          >
            <Plus size={16} />
            Add Programme
          </Button>
        )}
      </div>

      <OolaDataTable<Programme>
        columns={columns}
        data={filteredProgrammes}
        getRowKey={(programme) => programme.id}
        loading={programmesQuery.isLoading}
        error={
          programmesQuery.isError ? "Programmes could not be loaded." : null
        }
        emptyMessage="No programmes yet. Add one to configure its curriculum."
      />

      <Modal
        open={modalOpen}
        title={editingProgramme ? "Edit Programme" : "Add Programme"}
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
                saveMutation.isPending ||
                academicUnitsQuery.isLoading ||
                academicUnitsQuery.isError
              }
            >
              {saveMutation.isPending ? "Saving..." : "Save programme"}
            </Button>
          </>
        }
      >
        {formError && (
          <div className="institution-form-alert" role="alert">
            {formError}
          </div>
        )}

        <OolaFormField label="Code" htmlFor="programme-code" required>
          <OolaInput
            id="programme-code"
            value={form.code}
            onChange={(event) =>
              setForm((current) => ({ ...current, code: event.target.value }))
            }
            placeholder="BTCSE"
          />
        </OolaFormField>

        <OolaFormField label="Name" htmlFor="programme-name" required>
          <OolaInput
            id="programme-name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="B.Tech Computer Science and Engineering"
          />
        </OolaFormField>

        <OolaFormField
          label="Academic Unit / Department"
          htmlFor="programme-academic-unit"
        >
          <select
            id="programme-academic-unit"
            className="filter-select"
            value={form.academic_unit_id}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                academic_unit_id:
                  event.target.value === "" ? "" : Number(event.target.value),
              }))
            }
            disabled={
              academicUnitsQuery.isLoading || academicUnitsQuery.isError
            }
          >
            <option value="">
              {academicUnitsQuery.isLoading
                ? "Loading academic units..."
                : "Select academic unit (optional)"}
            </option>
            {academicUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {getAcademicUnitLabel(unit)}
                {unit.status === "inactive" ? " — Inactive" : ""}
              </option>
            ))}
          </select>
          <small className="institution-form-hint">
            Select the department or academic unit responsible for this
            programme.
          </small>
        </OolaFormField>

        <div className="institution-form-grid">
          <OolaFormField label="Level" htmlFor="programme-level">
            <select
              id="programme-level"
              className="filter-select"
              value={form.level}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  level: event.target.value as ProgrammeLevel,
                }))
              }
            >
              <option value="UG">Undergraduate (UG)</option>
              <option value="PG">Postgraduate (PG)</option>
              <option value="PHD">Doctoral (PHD)</option>
            </select>
          </OolaFormField>

          <OolaFormField label="Duration (semesters)" htmlFor="programme-duration">
            <OolaInput
              id="programme-duration"
              type="number"
              min={1}
              max={20}
              value={form.duration_semesters}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  duration_semesters: Number(event.target.value),
                }))
              }
            />
          </OolaFormField>
        </div>

        <OolaFormField label="Status" htmlFor="programme-status">
          <select
            id="programme-status"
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
      </Modal>
    </>
  );
};

export default ProgrammesPage;
