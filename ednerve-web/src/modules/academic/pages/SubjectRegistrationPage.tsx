import { OolaButton } from "../../../components";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Plus, Trash2, Search, WandSparkles, Pencil, Users } from "lucide-react";
import { toast } from "sonner";

import { academicService, academicStructureService } from "../../../shared/services/academic-service";
import type { ProgrammeSubject, SubjectRegistration } from "../../../shared/types/academic";
import { studentService } from "../../../shared/services/student-service";
import type { StudentProfile } from "../../../shared/services/student-service";
import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { DataTable, FilterSelect } from "../../../shared/crud";
import type { DataTableColumn } from "../../../shared/crud";
import { Alert, Badge, Button, FormField, Modal, SearchInput } from "../../../shared/ui";

type StudentListResponse = {
  data?: StudentProfile[];
  students?: StudentProfile[];
};

type ProgrammeSubjectWithSubject = ProgrammeSubject & {
  subject_id?: number;
  subject?: { id?: number; code?: string; name?: string };
};

type ElectiveGroupOption = {
  id: number;
  code: string;
  name: string;
  semester: number;
  required_choices: number;
  subjects?: Array<{ id: number }>;
};

const SubjectRegistrationPage = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const canManage = isInstitutionAdmin(user);

  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState<number | "">("");
  const [selectedSessionId, setSelectedSessionId] = useState<number | "">("");
  const [semester, setSemester] = useState<string>("");
  const [targetSectionId, setTargetSectionId] = useState("");

  const sessionsQ = useQuery({ queryKey: ["academic", "sessions"], queryFn: () => academicService.getSessions() });
  const studentsQ = useQuery({ queryKey: ["students", "all", studentSearch], queryFn: () => studentService.getStudents({ q: studentSearch || undefined, per_page: 50 }) });

  const students = useMemo(() => {
    const data = studentsQ.data as StudentListResponse | undefined;
    return data?.data ?? data?.students ?? [];
  }, [studentsQ.data]);

  const selectedStudent = useMemo(() => students.find(s => s.id === Number(selectedStudentId)) ?? null, [students, selectedStudentId]);

  const programmeId = selectedStudent?.programme_id ?? undefined;
  const programmeSubjectsQ = useQuery({
    queryKey: ["academic", "programme-subjects", programmeId],
    queryFn: () => academicService.getProgrammeSubjects(programmeId!),
    enabled: !!programmeId,
  });
  const electiveGroupsQ = useQuery({
    queryKey: ["academic", "elective-groups", programmeId, semester],
    queryFn: () => academicStructureService.getElectiveGroups({ programme_id: programmeId, semester: semester ? Number(semester) : undefined }),
    enabled: !!programmeId,
  });

  const sectionsQ = useQuery({
    queryKey: ["academic", "sections", selectedSessionId, programmeId],
    queryFn: () => academicService.getAcademicSections({ academic_session_id: Number(selectedSessionId), programme_id: Number(programmeId), status: "active" }),
    enabled: !!selectedSessionId && !!programmeId,
  });

  const regsQ = useQuery({
    queryKey: ["academic", "subject-registrations", selectedStudentId, selectedSessionId, semester],
    queryFn: () => academicService.getSubjectRegistrations({
      student_profile_id: selectedStudentId ? Number(selectedStudentId) : undefined,
      academic_session_id: selectedSessionId ? Number(selectedSessionId) : undefined,
      semester: semester ? Number(semester) : undefined,
    }),
    enabled: !!selectedStudentId && !!selectedSessionId,
  });

  const courses = useMemo(() => {
    const all = (programmeSubjectsQ.data?.subjects ?? []) as ProgrammeSubject[];
    if (!semester) return all;
    return all.filter(c => String(c.semester) === String(semester));
  }, [programmeSubjectsQ.data, semester]);
  const registrations = regsQ.data?.registrations ?? [];
  const registeredCourseIds = new Set(registrations.filter(r => r.status === "registered").map(r => r.programme_subject_id));
  const electiveGroups = (electiveGroupsQ.data as { groups?: ElectiveGroupOption[] } | undefined)?.groups ?? [];

  const [open, setOpen] = useState(false);
  const [editRegistration, setEditRegistration] = useState<SubjectRegistration | null>(null);
  const [editSubjectId, setEditSubjectId] = useState("");
  const [editGroupId, setEditGroupId] = useState("");
  const [editError, setEditError] = useState("");
  const [picked, setPicked] = useState<Record<number, { checked: boolean; elective_group_id: string | number }>>({});
  const [err, setErr] = useState("");

  const openRegister = () => {
    const init: Record<number, { checked: boolean; elective_group_id: string | number }> = {};
    courses.forEach(c => {
      if (!registeredCourseIds.has(c.id)) init[c.id] = { checked: false, elective_group_id: "" };
    });
    setPicked(init);
    setErr("");
    setOpen(true);
  };

  const registerMut = useMutation({
    mutationFn: async () => {
      if (!selectedStudentId || !selectedSessionId) throw new Error("Select student and session.");
      const items = (Object.entries(picked) as Array<[string, { checked: boolean; elective_group_id: string | number }]>)
        .filter(([, v]) => v.checked)
        .map(([courseId, v]) => ({
          programme_subject_id: Number(courseId),
          elective_group_id: v.elective_group_id === "" ? undefined : Number(v.elective_group_id),
        }));
      if (items.length === 0) throw new Error("Select at least one course.");
      return academicService.registerSubjects({
        student_profile_id: Number(selectedStudentId),
        academic_session_id: Number(selectedSessionId),
        semester: semester ? Number(semester) : undefined,
        items,
      });
    },
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: ["academic", "subject-registrations"] });
      const warn = res.errors && res.errors.length ? ` (${res.errors.length} skipped)` : "";
      toast.success((res.message || "Subjects registered.") + warn);
      if (res.errors && res.errors.length) toast.message(res.errors.join(" "));
      setOpen(false);
    },
    onError: (e) => setErr(getApiErrorMessage(e, "Unable to register subjects.")),
  });

  const assignSectionMut = useMutation({
    mutationFn: () => {
      if (!selectedStudentId || !targetSectionId) throw new Error("Select a student and section/batch.");
      return academicService.assignStudentToSection({ student_profile_id: Number(selectedStudentId), academic_section_id: Number(targetSectionId) });
    },
    onSuccess: async (res) => { await qc.invalidateQueries({ queryKey: ["students"] }); await qc.invalidateQueries({ queryKey: ["academic", "sections"] }); toast.success(res.message); },
    onError: (e) => toast.error(getApiErrorMessage(e, "Unable to assign student to section/batch.")),
  });

  const autoRegisterMut = useMutation({
    mutationFn: () => {
      if (!selectedStudentId || !selectedSessionId || !semester) throw new Error("Select a student, academic session and semester.");
      return academicService.autoPopulateSubjectRegistrations({ student_profile_id: Number(selectedStudentId), academic_session_id: Number(selectedSessionId), semester: Number(semester) });
    },
    onSuccess: async (res) => { await qc.invalidateQueries({ queryKey: ["academic", "subject-registrations"] }); toast.success(res.message); },
    onError: (e) => toast.error(getApiErrorMessage(e, "Unable to automatically register compulsory subjects.")),
  });

  const editRegistrationMut = useMutation({
    mutationFn: () => {
      if (!editRegistration || !editSubjectId) throw new Error("Select a replacement subject.");
      const selected = courses.find((course) => course.id === Number(editSubjectId));
      if (selected?.requirement_type === "elective" && !editGroupId) throw new Error("Select the elective group.");
      return academicService.updateSubjectRegistration(editRegistration.id, { programme_subject_id: Number(editSubjectId), elective_group_id: editGroupId ? Number(editGroupId) : null });
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["academic", "subject-registrations"] }); toast.success("Subject selection updated."); setEditRegistration(null); },
    onError: (e) => setEditError(getApiErrorMessage(e, "Unable to change subject selection.")),
  });

  const dropMut = useMutation({
    mutationFn: (reg: SubjectRegistration) => academicService.updateSubjectRegistration(reg.id, "dropped"),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["academic", "subject-registrations"] }); toast.success("Registration marked dropped."); },
    onError: (e) => toast.error(getApiErrorMessage(e, "Unable to update registration.")),
  });
  const delMut = useMutation({
    mutationFn: (reg: SubjectRegistration) => academicService.deleteSubjectRegistration(reg.id),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["academic", "subject-registrations"] }); toast.success("Registration removed."); },
    onError: (e) => toast.error(getApiErrorMessage(e, "Unable to remove registration.")),
  });

  const findGroupsForCourse = (c: ProgrammeSubject) => {
    if (c.requirement_type !== "elective") return [];
    const course = c as ProgrammeSubjectWithSubject;
    const subjectId = course.subject_id ?? course.subject?.id;
    return electiveGroups.filter((group) =>
      group.semester === c.semester && (group.subjects ?? []).some((subject) => subject.id === subjectId)
    );
  };

  const cols: DataTableColumn<SubjectRegistration>[] = [
    { key: "course", header: "Subject", render: (r) => <div className="institution-name-cell"><div className="institution-avatar"><ClipboardList size={17} /></div><div><strong>{r.programme_subject?.subject?.code ?? ""} — {r.programme_subject?.subject?.name ?? "Subject"}</strong><span className="institution-mono">Sem {r.semester ?? r.programme_subject?.semester ?? "—"} · {r.programme_subject?.requirement_type ?? ""}{r.elective_group ? ` · ${r.elective_group.code}` : ""}</span></div></div> },
    { key: "session", header: "Session", render: (r) => <span>{r.academic_session?.code ?? r.academic_session_id}</span> },
    { key: "status", header: "Status", render: (r) => <Badge tone={r.status === "registered" ? "success" : r.status === "completed" ? "info" : "warning"}>{r.status}</Badge> },
    ...(canManage ? [{ key: "actions", header: "", render: (r: SubjectRegistration) => (
      <span className="institution-row-actions">
        {r.status === "registered" && <OolaButton type="button" className="institution-icon-button" title="Change subject" onClick={() => { setEditRegistration(r); setEditSubjectId(String(r.programme_subject_id)); setEditGroupId(r.elective_group_id ? String(r.elective_group_id) : ""); setEditError(""); }}><Pencil size={16} /></OolaButton>}
        {r.status === "registered" && <OolaButton type="button" className="institution-icon-button" title="Mark dropped" onClick={() => { if (window.confirm("Mark this registration as dropped?")) dropMut.mutate(r); }}>Drop</OolaButton>}
        <OolaButton type="button" className="institution-icon-button danger" title="Remove" onClick={() => { if (window.confirm("Remove this registration record?")) delMut.mutate(r); }}><Trash2 size={16} /></OolaButton>
      </span>
    )} as DataTableColumn<SubjectRegistration>] : []),
  ];

  return (
    <>
      <div className="institution-directory-toolbar academic-registration-toolbar">
        <SearchInput icon={Search} placeholder="Search students by name/email..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} aria-label="Search students" />
        <FilterSelect aria-label="Select student" value={selectedStudentId === "" ? "" : String(selectedStudentId)} onChange={(v) => setSelectedStudentId(v ? Number(v) : "")}>
          <option value="">Select student...</option>
          {students.map(s => <option key={s.id} value={String(s.id)}>{s.user?.name ?? `Student #${s.id}`} ({s.user?.email ?? s.application_number ?? s.id})</option>)}
        </FilterSelect>
        <FilterSelect aria-label="Select session" value={selectedSessionId === "" ? "" : String(selectedSessionId)} onChange={(v) => setSelectedSessionId(v ? Number(v) : "")}>
          <option value="">Select session...</option>
          {(sessionsQ.data?.sessions ?? []).map(s => <option key={s.id} value={String(s.id)}>{s.code} — {s.name}</option>)}
        </FilterSelect>
        <FilterSelect aria-label="Semester" value={semester} onChange={setSemester}>
          <option value="">All semesters</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map(n => <option key={n} value={String(n)}>Semester {n}</option>)}
        </FilterSelect>
        {canManage && <><Button type="button" variant="secondary" onClick={() => autoRegisterMut.mutate()} disabled={!selectedStudentId || !selectedSessionId || !programmeId || !semester || autoRegisterMut.isPending}><WandSparkles size={16} /> {autoRegisterMut.isPending ? "Registering..." : "Auto-register Compulsory"}</Button><Button type="button" onClick={openRegister} disabled={!selectedStudentId || !selectedSessionId || !programmeId}><Plus size={16} /> Add Subject Selection</Button></>}
      </div>
      {canManage && selectedStudentId && selectedSessionId && programmeId && <div className="institution-directory-toolbar" style={{ marginBottom: 12 }}><span className="institution-muted">Assign / reassign selected student to a section or batch:</span><FilterSelect aria-label="Section or batch" value={targetSectionId} onChange={setTargetSectionId}><option value="">Select section/batch...</option>{(sectionsQ.data?.sections ?? []).map(section => <option key={section.id} value={section.id}>{section.code} — {section.name} ({section.capacity ?? "—"} capacity)</option>)}</FilterSelect><Button variant="secondary" disabled={!targetSectionId || assignSectionMut.isPending} onClick={() => assignSectionMut.mutate()}><Users size={16} /> {assignSectionMut.isPending ? "Assigning..." : "Assign Student"}</Button></div>}

      {!selectedStudentId || !selectedSessionId ? (
        <Alert tone="info">Select a student and an academic session to view and manage subject registrations.</Alert>
      ) : !programmeId ? (
        <Alert tone="warning">Selected student has no programme assigned. Assign a programme to the student profile first.</Alert>
      ) : (
        <DataTable<SubjectRegistration> columns={cols} rows={registrations} rowKey={(r) => r.id} loading={regsQ.isLoading} error={regsQ.isError ? "Could not load registrations." : null} emptyMessage="No subject registrations for this student and semester yet." />
      )}

      <Modal open={open} title="Register Subjects" onClose={() => setOpen(false)}
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => { setErr(""); registerMut.mutate(); }} disabled={registerMut.isPending}>{registerMut.isPending ? "Registering..." : "Register selected"}</Button></>}>
        {err && <div className="institution-form-alert" role="alert">{err}</div>}
        <p className="institution-muted academic-registration-intro">Select programme subjects for registration for <strong>{selectedStudent?.user?.name ?? "student"}</strong> in the chosen session. Elective choices are enforced against elective group rules and capacity.</p>
        {courses.filter(c => !registeredCourseIds.has(c.id)).length === 0 ? (
          <Alert tone="info">No unregistered courses found for this programme/semester selection.</Alert>
        ) : (
          <div className="academic-registration-course-list">
            {courses.filter(c => !registeredCourseIds.has(c.id)).map(c => {
              const groups = findGroupsForCourse(c);
              const row = picked[c.id] ?? { checked: false, elective_group_id: "" };
              return (
                <label key={c.id} className="academic-registration-course-option">
                  <input type="checkbox" className="academic-registration-course-checkbox" checked={row.checked} onChange={(e) => setPicked(p => ({ ...p, [c.id]: { ...row, checked: e.target.checked } }))} />
                  <div>
                    <div><strong>{(c as ProgrammeSubjectWithSubject).subject?.code ?? ""} {(c as ProgrammeSubjectWithSubject).subject?.name ?? `Course #${c.id}`}</strong> <Badge tone={c.requirement_type === "elective" ? "info" : "neutral"}>{c.requirement_type}</Badge> <span className="institution-mono">Sem {c.semester}</span></div>
                    {c.requirement_type === "elective" && groups.length > 0 && (
                      <FormField label="Elective group" htmlFor={`eg-${c.id}`}>
                        <select id={`eg-${c.id}`} className="filter-select" value={row.elective_group_id} onChange={(e) => setPicked(p => ({ ...p, [c.id]: { ...row, elective_group_id: e.target.value } }))}>
                          <option value="">{groups.length === 1 ? `${groups[0].code} (auto)` : "Select group..."}</option>
                          {groups.map((g) => <option key={g.id} value={g.id}>{g.code} — {g.name} (need {g.required_choices})</option>)}
                        </select>
                      </FormField>
                    )}
                    {c.requirement_type === "elective" && groups.length === 0 && <div className="institution-muted">No elective group found for this subject in this programme/semester (backend will reject if not valid).</div>}
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </Modal>
      <Modal open={!!editRegistration} title="Change Subject Selection" onClose={() => setEditRegistration(null)} footer={<><Button variant="secondary" onClick={() => setEditRegistration(null)}>Cancel</Button><Button disabled={editRegistrationMut.isPending} onClick={() => editRegistrationMut.mutate()}>{editRegistrationMut.isPending ? "Updating..." : "Save Change"}</Button></>}>
        {editError && <div className="institution-form-alert" role="alert">{editError}</div>}
        <p className="institution-muted">Select another eligible subject from the same programme and semester. The change will be recorded in the audit log.</p>
        <FormField label="Subject" htmlFor="edit-registration-subject"><select id="edit-registration-subject" className="filter-select" value={editSubjectId} onChange={e => { setEditSubjectId(e.target.value); setEditGroupId(""); }}>{courses.map(c => <option key={c.id} value={c.id}>{(c as ProgrammeSubjectWithSubject).subject?.code ?? `#${c.id}`} — {(c as ProgrammeSubjectWithSubject).subject?.name ?? "Subject"} ({c.requirement_type})</option>)}</select></FormField>
        {courses.find(c => c.id === Number(editSubjectId))?.requirement_type === "elective" && <FormField label="Elective group" htmlFor="edit-registration-group"><select id="edit-registration-group" className="filter-select" value={editGroupId} onChange={e => setEditGroupId(e.target.value)}><option value="">Select elective group...</option>{findGroupsForCourse(courses.find(c => c.id === Number(editSubjectId))!).map(g => <option key={g.id} value={g.id}>{g.code} — {g.name}</option>)}</select></FormField>}
      </Modal>
    </>
  );
};

export default SubjectRegistrationPage;
