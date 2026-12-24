import { OolaButton } from "../../../components";
import { ArrowLeft, BookOpenCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { academicService } from "../../../shared/services/academic-service";
import type { ProgrammeSubject, CurriculumEntryType, CreateProgrammeSubjectPayload } from "../../../shared/types/academic";
import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { Alert, Badge, Button, FormField, Input, Modal, Spinner } from "../../../shared/ui";

const EMPTY_LIST: never[] = [];
const emptyForm = {
  subject_id: "" as string | number,
  semester: 1,
  entry_type: "regular" as CurriculumEntryType,
  curriculum_code: "DEFAULT",
  requirement_type: "core" as "core" | "elective",
  lecture_hours: 0,
  tutorial_hours: 0,
  practical_hours: 0,
  experiential_hours: 0,
  theory_marks: "" as string | number,
  practical_marks: "" as string | number,
  oral_marks: "" as string | number,
  duration_weeks: "" as string | number,
  credit_override: "" as string | number,
};
type CurriculumForm = typeof emptyForm;

const ProgrammeSubjectsPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const canManage = isInstitutionAdmin(user);
  const { programmeId } = useParams<{ programmeId: string }>();
  const id = Number(programmeId);

  const [entryFilter, setEntryFilter] = useState<CurriculumEntryType>("regular");
  const [curriculumFilter, setCurriculumFilter] = useState("DEFAULT");
  const [semesterFilter, setSemesterFilter] = useState("all");

  const programmeQuery = useQuery({
    queryKey: ["academic", "programme", id, entryFilter, curriculumFilter, semesterFilter],
    queryFn: () => academicService.getProgrammeSubjects(id, {
      entry_type: entryFilter,
      curriculum_code: curriculumFilter,
      semester: semesterFilter === "all" ? undefined : Number(semesterFilter),
    }),
    enabled: Number.isFinite(id) && id > 0,
  });
  const subjectsQuery = useQuery({
    queryKey: ["academic", "subjects"],
    queryFn: () => academicService.getSubjects(),
  });

  const mappedSubjects = programmeQuery.data?.subjects ?? EMPTY_LIST;
  const allSubjects = subjectsQuery.data?.subjects ?? EMPTY_LIST;
  const mappedSubjectIds = useMemo(() => new Set(mappedSubjects.map((row) => row.subject?.id)), [mappedSubjects]);
  const subjectsBySemester = useMemo(() => mappedSubjects.reduce<Record<number, ProgrammeSubject[]>>((acc, row) => {
    (acc[row.semester] ||= []).push(row);
    return acc;
  }, {}), [mappedSubjects]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProgrammeSubject | null>(null);
  const [form, setForm] = useState<CurriculumForm>(emptyForm);
  const [formError, setFormError] = useState("");

  const openAddModal = () => {
    setEditing(null);
    setForm({ ...emptyForm, entry_type: entryFilter, curriculum_code: curriculumFilter });
    setFormError("");
    setModalOpen(true);
  };
  const openEditModal = (row: ProgrammeSubject) => {
    setEditing(row);
    setForm({
      ...emptyForm,
      subject_id: row.subject?.id ?? "",
      semester: row.semester,
      entry_type: row.entry_type,
      curriculum_code: row.curriculum_code,
      requirement_type: row.requirement_type,
      lecture_hours: row.lecture_hours ?? 0,
      tutorial_hours: row.tutorial_hours ?? 0,
      practical_hours: row.practical_hours ?? 0,
      experiential_hours: row.experiential_hours ?? 0,
      theory_marks: row.theory_marks ?? "",
      practical_marks: row.practical_marks ?? "",
      oral_marks: row.oral_marks ?? "",
      duration_weeks: row.duration_weeks ?? "",
      credit_override: row.credit_override ?? "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const optionalNumber = (value: string | number) => value === "" ? null : Number(value);
      if (editing) {
        return academicService.updateProgrammeSubject(editing.id, {
          semester: Number(form.semester),
          requirement_type: form.requirement_type,
          lecture_hours: Number(form.lecture_hours),
          tutorial_hours: Number(form.tutorial_hours),
          practical_hours: Number(form.practical_hours),
          experiential_hours: Number(form.experiential_hours),
          theory_marks: optionalNumber(form.theory_marks),
          practical_marks: optionalNumber(form.practical_marks),
          oral_marks: optionalNumber(form.oral_marks),
          duration_weeks: optionalNumber(form.duration_weeks),
          credit_override: optionalNumber(form.credit_override),
        });
      }
      const payload: CreateProgrammeSubjectPayload = {
        programme_id: id,
        subject_id: Number(form.subject_id),
        semester: Number(form.semester),
        entry_type: form.entry_type,
        curriculum_code: form.curriculum_code.trim() || "DEFAULT",
        requirement_type: form.requirement_type,
        lecture_hours: Number(form.lecture_hours),
        tutorial_hours: Number(form.tutorial_hours),
        practical_hours: Number(form.practical_hours),
        experiential_hours: Number(form.experiential_hours),
        theory_marks: optionalNumber(form.theory_marks),
        practical_marks: optionalNumber(form.practical_marks),
        oral_marks: optionalNumber(form.oral_marks),
        duration_weeks: optionalNumber(form.duration_weeks),
        credit_override: optionalNumber(form.credit_override),
      };
      return academicService.mapProgrammeSubject(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "programme", id] });
      toast.success(editing ? "Curriculum mapping updated." : "Subject mapped to programme.");
      setModalOpen(false);
    },
    onError: (error) => setFormError(getApiErrorMessage(error, "Unable to save this curriculum mapping.")),
  });

  const removeMutation = useMutation({
    mutationFn: (courseId: number) => academicService.removeProgrammeSubject(courseId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "programme", id] });
      toast.success("Subject removed from programme.");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Unable to remove this mapping.")),
  });

  const handleSave = () => {
    setFormError("");
    if (!editing && form.subject_id === "") return setFormError("Select a subject.");
    if (!Number.isFinite(Number(form.semester)) || Number(form.semester) < 1) return setFormError("Semester must be at least 1.");
    if (!form.curriculum_code.trim()) return setFormError("Curriculum code is required.");
    saveMutation.mutate();
  };

  if (programmeQuery.isLoading) return <div className="dashboard-state"><Spinner size={20} /><p>Loading programme curriculum...</p></div>;
  if (programmeQuery.isError || !programmeQuery.data) return <div className="dashboard-state"><Alert tone="error">Unable to load the programme curriculum. Please try again.</Alert><OolaButton type="button" className="workspace-action-button" onClick={() => void programmeQuery.refetch()}>Retry</OolaButton></div>;

  const programme = programmeQuery.data.programme;
  const inputNumber = (label: string, key: keyof CurriculumForm, min = 0, step = "1") => (
    <FormField label={label} htmlFor={`curriculum-${key}`}>
      <Input id={`curriculum-${key}`} type="number" min={min} step={step} value={String(form[key])}
        onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value === "" ? "" : Number(event.target.value) }))} />
    </FormField>
  );

  return <>
    <div className="institution-directory-toolbar">
      <Button type="button" variant="secondary" onClick={() => navigate(-1)}><ArrowLeft size={16} />Back</Button>
      <div className="institution-name-cell academic-programme-heading">
        <div className="institution-avatar"><BookOpenCheck size={17} /></div>
        <div><strong>{programme.name}</strong><span className="institution-mono">{programme.code} · {programme.level} · {programme.duration_semesters} semesters</span></div>
      </div>
      <select className="filter-select" aria-label="Curriculum entry type" value={entryFilter} onChange={(e) => setEntryFilter(e.target.value as CurriculumEntryType)}>
        <option value="regular">Regular Entry</option><option value="lateral_entry">Lateral Entry</option>
      </select>
      <Input aria-label="Curriculum code" value={curriculumFilter} onChange={(e) => setCurriculumFilter(e.target.value || "DEFAULT")} placeholder="Curriculum code" />
      <select className="filter-select" aria-label="Filter semester" value={semesterFilter} onChange={(e) => setSemesterFilter(e.target.value)}>
        <option value="all">All Semesters</option>
        {Array.from({ length: programme.duration_semesters }, (_, i) => i + 1).map((n) => <option key={n} value={n}>Semester {n}</option>)}
      </select>
      {canManage && <Button type="button" onClick={openAddModal}><Plus size={16} />Add Subject</Button>}
    </div>

    {mappedSubjects.length === 0 ? <div className="institution-admin-panel academic-programme-empty-panel"><p className="academic-programme-empty-copy">No subjects mapped for {entryFilter === "regular" ? "regular entry" : "lateral entry"} curriculum "{curriculumFilter}". Add subjects to build this curriculum.</p></div> :
      Object.keys(subjectsBySemester).map(Number).sort((a,b) => a-b).map((semester) => <section key={semester} className="institution-admin-panel academic-programme-semester-panel">
        <h3>Semester {semester}</h3>
        <div className="academic-programme-course-list">
          {subjectsBySemester[semester].map((course) => <div key={course.id} className="academic-programme-course-row">
            <div className="academic-programme-course-main">
              <strong>{course.subject?.name ?? "Unknown subject"}</strong>
              <div className="institution-mono academic-programme-course-meta">
                {course.subject?.code} · {course.credit_override ?? course.subject?.credits} credits · {course.entry_type} · {course.curriculum_code}
              </div>
              <div className="institution-mono academic-programme-course-meta">
                L {course.lecture_hours} · T {course.tutorial_hours} · P {course.practical_hours} · EL {course.experiential_hours}
                {" · "}TH {course.theory_marks ?? "—"} · PR {course.practical_marks ?? "—"} · OR {course.oral_marks ?? "—"}
                {course.duration_weeks !== null ? ` · ${course.duration_weeks} weeks` : ""}
              </div>
            </div>
            <div className="academic-programme-course-actions">
              <Badge tone={course.requirement_type === "core" ? "info" : "warning"}>{course.requirement_type}</Badge>
              {canManage && <>
                <OolaButton type="button" className="institution-icon-button" title="Edit curriculum mapping" onClick={() => openEditModal(course)}><Pencil size={16} /></OolaButton>
                <OolaButton type="button" className="institution-icon-button danger" title="Remove from programme" onClick={() => { if (window.confirm(`Remove "${course.subject?.name ?? "Subject"}" from this programme?`)) removeMutation.mutate(course.id); }}><Trash2 size={16} /></OolaButton>
              </>}
            </div>
          </div>)}
        </div>
      </section>)
    }

    <Modal open={modalOpen} title={editing ? "Edit Curriculum Mapping" : "Add Subject to Programme"} onClose={() => setModalOpen(false)} footer={<>
      <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
      <Button type="button" onClick={handleSave} disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving..." : editing ? "Save changes" : "Add subject"}</Button>
    </>}>
      {formError && <div className="institution-form-alert" role="alert">{formError}</div>}
      {!editing && <FormField label="Subject" htmlFor="map-subject" required><select id="map-subject" className="filter-select" value={form.subject_id} onChange={(e) => setForm((v) => ({ ...v, subject_id: e.target.value }))}>
        <option value="">Select subject...</option>
        {allSubjects.filter((subject) => !mappedSubjectIds.has(subject.id)).map((subject) => <option key={subject.id} value={subject.id}>{subject.code} — {subject.name} ({subject.credits} credits)</option>)}
      </select></FormField>}
      <div className="institution-form-grid">
        <FormField label="Semester" htmlFor="curriculum-semester"><Input id="curriculum-semester" type="number" min={1} max={20} value={form.semester} onChange={(e) => setForm((v) => ({ ...v, semester: Number(e.target.value) }))} /></FormField>
        <FormField label="Requirement" htmlFor="curriculum-requirement"><select id="curriculum-requirement" className="filter-select" value={form.requirement_type} onChange={(e) => setForm((v) => ({ ...v, requirement_type: e.target.value as "core" | "elective" }))}><option value="core">Core</option><option value="elective">Elective</option></select></FormField>
      </div>
      {!editing && <div className="institution-form-grid">
        <FormField label="Entry type" htmlFor="curriculum-entry"><select id="curriculum-entry" className="filter-select" value={form.entry_type} onChange={(e) => setForm((v) => ({ ...v, entry_type: e.target.value as CurriculumEntryType }))}><option value="regular">Regular Entry</option><option value="lateral_entry">Lateral Entry</option></select></FormField>
        <FormField label="Curriculum code" htmlFor="curriculum-code"><Input id="curriculum-code" value={form.curriculum_code} onChange={(e) => setForm((v) => ({ ...v, curriculum_code: e.target.value.toUpperCase() }))} placeholder="DEFAULT" /></FormField>
      </div>}
      <h4>Course structure</h4>
      <div className="institution-form-grid">{inputNumber("Lecture hours (L)", "lecture_hours")}{inputNumber("Tutorial hours (T)", "tutorial_hours")}{inputNumber("Practical hours (P)", "practical_hours")}{inputNumber("Experiential hours (EL)", "experiential_hours")}</div>
      <div className="institution-form-grid">{inputNumber("Theory marks (TH)", "theory_marks", 0, "0.01")}{inputNumber("Practical marks (PR)", "practical_marks", 0, "0.01")}{inputNumber("Oral marks (OR)", "oral_marks", 0, "0.01")}{inputNumber("Duration (weeks)", "duration_weeks", 0, "0.1")}</div>
      {inputNumber("Credit override (optional)", "credit_override", 0, "0.1")}
      <p className="institution-muted">Leave marks, duration and credit override blank when the curriculum source does not specify them.</p>
    </Modal>
  </>;
};

export default ProgrammeSubjectsPage;
