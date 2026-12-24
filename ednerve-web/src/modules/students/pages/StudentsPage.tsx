import { OolaButton } from "../../../components";
import { useState } from "react";
import {
  GraduationCap,
  Mail,
  PhoneCall,
  Eye,
  X,
  BookOpen,
  CalendarCheck,
  FileText,
  TrendingUp,
  Files,
} from "lucide-react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { studentService } from "../../../shared/services/student-service";
import type { StudentProfile, EnrollmentStatus, StudentAcademicRecords } from "../../../shared/services/student-service";
import { useAuth } from "../../../contexts/AuthContext";
import { hasPermissions, isInstitutionAdmin, toRbacSubject } from "../../../shared/lib/rbac";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { getApiErrorMessage } from "../../../shared/lib/api-error";

import {
  DataTable,
  FilterSelect,
  PaginationControls,
} from "../../../shared/crud";
import type { DataTableColumn } from "../../../shared/crud";
import {
  Alert,
  Badge,
  Button,
  Modal,
  SearchInput,
} from "../../../shared/ui";
import { Search } from "lucide-react";
import StudentArtifactsPanel from "../components/StudentArtifactsPanel";

const STATUS_TONE: Record<EnrollmentStatus, "success" | "warning" | "info" | "danger" | "neutral"> = {
  current: "info",
  leave: "warning",
  withheld: "danger",
  graduated: "success",
  terminated: "neutral",
};

const STATUS_LABEL: Record<EnrollmentStatus, string> = {
  current: "Current",
  leave: "On Leave",
  withheld: "Withheld",
  graduated: "Graduated",
  terminated: "Terminated",
};

const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  "current",
  "leave",
  "withheld",
  "graduated",
  "terminated",
];

const StudentsPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManage = isInstitutionAdmin(user);
  const canViewStudentRecords = canManage || Boolean(
    user?.active_role_assignments?.some((assignment) =>
      ["registrar", "examination_officer"].includes(assignment.role?.code ?? "")
    )
  );
  const canManageDocuments = canManage || hasPermissions(toRbacSubject(user), ["student_documents.view"]);
  const canManageCertificates = canManage || hasPermissions(toRbacSubject(user), ["student_certificates.view"]);
  const canEditDocuments = canManage || hasPermissions(toRbacSubject(user), ["student_documents.manage"]);
  const canEditCertificates = canManage || hasPermissions(toRbacSubject(user), ["student_certificates.manage"]);
  const canAuditStudentRecords = canManage || hasPermissions(toRbacSubject(user), ["student_records.audit"]);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 400);

  const studentsQuery = useQuery({
    queryKey: ["students", "list", page, debouncedSearch, statusFilter],
    queryFn: () =>
      studentService.getStudents({
        page,
        q: debouncedSearch || undefined,
        status: (statusFilter as EnrollmentStatus | undefined) || undefined,
        per_page: 20,
      }),
  });

  const students = studentsQuery.data?.data ?? [];
  const lastPage = studentsQuery.data?.last_page ?? 1;
  const total = studentsQuery.data?.total ?? 0;
  const from = studentsQuery.data?.from ?? null;
  const to = studentsQuery.data?.to ?? null;

  // ---------- Modal state ----------
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "academic" | "attendance" | "results" | "artifacts">("overview");

  const selectedProfileQuery = useQuery({
    queryKey: ["students", "profile", selectedId],
    queryFn: () => studentService.getStudent(selectedId!),
    enabled: selectedId !== null,
  });

  const detail = selectedProfileQuery.data?.student ?? null;

  const academicRecordsQuery = useQuery({
    queryKey: ["students", "academic-records", selectedId],
    queryFn: () => studentService.getAcademicRecords(selectedId!),
    enabled: selectedId !== null,
  });
  const academicRecords: StudentAcademicRecords | undefined = academicRecordsQuery.data;

  const openStudent = (id: number) => {
    setActiveTab("overview");
    setSelectedId(id);
  };

  const closeStudent = () => {
    setSelectedId(null);
    setActiveTab("overview");
  };

  const updateStatusMutation = useMutation({
    mutationFn: ({ status, remarks }: { status: EnrollmentStatus; remarks?: string }) =>
      studentService.updateStudentStatus(selectedId!, {
        enrollment_status: status,
        left_on: status === "graduated" ? new Date().toISOString().slice(0, 10) : undefined,
        remarks,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success("Enrollment status updated.");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Unable to update status."));
    },
  });

  const columns: DataTableColumn<StudentProfile>[] = [
    {
      key: "student",
      header: "Student",
      render: (student) => (
        <div className="institution-name-cell">
          <div className="institution-avatar">
            <GraduationCap size={17} />
          </div>
          <div>
            <strong>{student.user?.name ?? "—"}</strong>
            <span className="institution-mono">{student.user?.email ?? "—"}</span>
          </div>
        </div>
      ),
    },
    {
      key: "registration",
      header: "Registration #",
      render: (student) => (
        <span className="institution-mono">{student.registration_number ?? "—"}</span>
      ),
    },
    {
      key: "application",
      header: "Application #",
      render: (student) => (
        <span className="institution-mono">{student.application_number ?? "—"}</span>
      ),
    },
    {
      key: "programme",
      header: "Programme",
      render: (student) =>
        student.programme ? `${student.programme.code} — ${student.programme.name}` : "—",
    },
    {
      key: "session",
      header: "Session",
      render: (student) => (
        <span className="institution-mono">
          {student.academic_session?.code ?? "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (student) => (
        <Badge tone={STATUS_TONE[student.enrollment_status]}>
          {STATUS_LABEL[student.enrollment_status]}
        </Badge>
      ),
    },
    {
      key: "admitted",
      header: "Admitted",
      render: (student) => (
        <span className="institution-mono">
          {student.admitted_on?.slice(0, 10) ?? "—"}
        </span>
      ),
    },
    ...(canViewStudentRecords
      ? [
          {
            key: "actions",
            header: "",
            render: (student: StudentProfile) => (
              <OolaButton
                type="button"
                className="institution-icon-button"
                title="View student profile"
                aria-label={`View profile for ${student.user?.name ?? "student"}`}
                onClick={() => openStudent(student.id)}
              >
                <Eye size={16} aria-hidden="true" />
              </OolaButton>
            ),
          } as DataTableColumn<StudentProfile>,
        ]
      : []),
  ];

  return (
    <>
      {studentsQuery.isError && (
        <Alert tone="error" className="students-directory-error">
          Unable to load students. Please try again.
          <OolaButton
            type="button"
            onClick={() => void studentsQuery.refetch()}
          >
            Retry
          </OolaButton>
        </Alert>
      )}

      <div className="students-directory-toolbar">
        <SearchInput
          icon={Search}
          placeholder="Search by name, email, registration or application number..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search students"
        />

        <FilterSelect
          aria-label="Filter by enrollment status"
          value={statusFilter}
          onChange={setStatusFilter}
        >
          <option value="">All Statuses</option>
          {ENROLLMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </FilterSelect>
      </div>

      <DataTable<StudentProfile>
        columns={columns}
        rows={students}
        rowKey={(student) => student.id}
        loading={studentsQuery.isLoading}
        error={
          studentsQuery.isError
            ? "Students could not be loaded."
            : null
        }
        emptyMessage="No students match the current filters."
      />

      <PaginationControls
        page={page}
        lastPage={lastPage}
        total={total}
        from={from}
        to={to}
        loading={studentsQuery.isFetching}
        onPageChange={setPage}
        itemLabel="students"
      />

      <Modal
        open={selectedId !== null}
        title={detail ? `${detail.user?.name ?? "Student"} · ${detail.application_number ?? "unknown student"}` : "Student"}
        onClose={closeStudent}
        maxWidth={1040}
        footer={
          <div className="students-modal-footer-actions">
            {detail && (
              <select
                className="filter-select students-status-select"
                aria-label="Update enrollment status"
                value={detail.enrollment_status}
                disabled={updateStatusMutation.isPending || !canManage}
                onChange={(event) => {
                  const next = event.target.value as EnrollmentStatus;
                  if (next !== detail.enrollment_status) {
                    updateStatusMutation.mutate({ status: next });
                  }
                }}
              >
                {ENROLLMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            )}
            <Button type="button" variant="secondary" size="sm" onClick={closeStudent}>
              <X size={14} /> Close
            </Button>
          </div>
        }
      >
        {detail ? (
          <div className="students-profile-content students-360">
            <div className="students-profile-heading">
              <div>
                <div className="students-profile-name">{detail.user?.name}</div>
                <div className="institution-mono">
                  <Mail size={12} aria-hidden="true" /> {detail.user?.email}
                  {detail.user?.phone && (
                    <> · <PhoneCall size={12} aria-hidden="true" /> {detail.user.phone}</>
                  )}
                </div>
                <div className="students-360-meta">
                  <span>{detail.application_number ?? "No application number"}</span>
                  <span>{detail.programme ? `${detail.programme.code} · ${detail.programme.name}` : "Programme not assigned"}</span>
                  <span>{detail.academic_session?.code ?? "Session not assigned"}</span>
                </div>
              </div>
              <Badge tone={STATUS_TONE[detail.enrollment_status]}>
                {STATUS_LABEL[detail.enrollment_status]}
              </Badge>
            </div>

            <div className="students-360-tabs" role="tablist" aria-label="Student record sections">
              <OolaButton type="button" role="tab" aria-selected={activeTab === "overview"} className={activeTab === "overview" ? "is-active" : ""} onClick={() => setActiveTab("overview")}>
                <Eye size={15} /> Overview
              </OolaButton>
              <OolaButton type="button" role="tab" aria-selected={activeTab === "academic"} className={activeTab === "academic" ? "is-active" : ""} onClick={() => setActiveTab("academic")}>
                <BookOpen size={15} /> Academic history
              </OolaButton>
              <OolaButton type="button" role="tab" aria-selected={activeTab === "attendance"} className={activeTab === "attendance" ? "is-active" : ""} onClick={() => setActiveTab("attendance")}>
                <CalendarCheck size={15} /> Attendance
              </OolaButton>
              <OolaButton type="button" role="tab" aria-selected={activeTab === "results"} className={activeTab === "results" ? "is-active" : ""} onClick={() => setActiveTab("results")}>
                <TrendingUp size={15} /> Results & GPA
              </OolaButton>
              {(canManageDocuments || canManageCertificates) && <OolaButton type="button" role="tab" aria-selected={activeTab === "artifacts"} className={activeTab === "artifacts" ? "is-active" : ""} onClick={() => setActiveTab("artifacts")}>
                <Files size={15} /> Documents & certificates
              </OolaButton>}
            </div>

            {academicRecordsQuery.isError && (
              <Alert tone="error">
                Academic records could not be loaded. Your student profile is available, but please retry the academic record request.
                <OolaButton type="button" onClick={() => void academicRecordsQuery.refetch()}>Retry</OolaButton>
              </Alert>
            )}

            {academicRecordsQuery.isLoading ? (
              <p className="students-profile-loading" role="status">Loading Student 360 academic records…</p>
            ) : (
              <>
                {activeTab === "overview" && (
                  <div className="students-360-overview">
                    <div className="students-360-stat-grid">
                      <div className="students-360-stat">
                        <span>Attendance</span>
                        <strong>{academicRecords?.attendance.summary.attendance_percentage == null ? "—" : `${academicRecords.attendance.summary.attendance_percentage}%`}</strong>
                        <small>{academicRecords?.attendance.summary.attended_classes ?? 0} of {academicRecords?.attendance.summary.total_classes ?? 0} classes</small>
                      </div>
                      <div className="students-360-stat">
                        <span>Registered subjects</span>
                        <strong>{academicRecords?.academic.total_registered_subjects ?? 0}</strong>
                        <small>{academicRecords?.academic.completed_subjects ?? 0} completed</small>
                      </div>
                      <div className="students-360-stat">
                        <span>Published results</span>
                        <strong>{academicRecords?.examinations.published_results.length ?? 0}</strong>
                        <small>Officially published examinations</small>
                      </div>
                      <div className="students-360-stat">
                        <span>CGPA</span>
                        <strong>{academicRecords?.gpa.cgpa == null ? "—" : academicRecords.gpa.cgpa.toFixed(2)}</strong>
                        <small>{academicRecords?.gpa.available ? `${academicRecords.gpa.total_credits} credits counted` : "Awaiting eligible published results"}</small>
                      </div>
                    </div>
                    <div className="institution-admin-detail-list">
                      <div><dt>Father's name</dt><dd>{detail.father_name ?? "—"}</dd></div>
                      <div><dt>Mother's name</dt><dd>{detail.mother_name ?? "—"}</dd></div>
                      <div><dt>Gender / Category</dt><dd>{detail.gender ?? "—"} · {detail.category ?? "—"}</dd></div>
                      <div><dt>Date of birth</dt><dd>{detail.dob ? String(detail.dob).slice(0, 10) : "—"}</dd></div>
                      <div><dt>Guardian</dt><dd>{detail.guardian_name ?? "—"}{detail.guardian_relation ? ` (${detail.guardian_relation})` : ""}{detail.guardian_phone ? ` · ${detail.guardian_phone}` : ""}</dd></div>
                      <div><dt>Address</dt><dd>{[detail.address_line, detail.city, detail.state, detail.pin_code].filter(Boolean).join(", ") || "Not provided"}</dd></div>
                      <div><dt>Admitted</dt><dd>{detail.admitted_on ? String(detail.admitted_on).slice(0, 10) : "—"}{detail.left_on ? ` · Left: ${String(detail.left_on).slice(0, 10)}` : ""}</dd></div>
                      <div><dt>Remarks</dt><dd>{detail.remarks ?? "—"}</dd></div>
                    </div>
                  </div>
                )}

                {activeTab === "academic" && (
                  <div className="students-360-section">
                    <div className="students-360-section-heading">
                      <div><h3>Subject registration history</h3><p>Session-wise and semester-wise course registrations.</p></div>
                      <Badge tone="info">{academicRecords?.academic.registrations.length ?? 0} records</Badge>
                    </div>
                    {academicRecords?.academic.registrations.length ? (
                      <div className="students-360-table-wrap">
                        <table className="students-360-table">
                          <thead><tr><th>Session</th><th>Semester</th><th>Subject</th><th>Credits</th><th>Type</th><th>Status</th></tr></thead>
                          <tbody>{academicRecords.academic.registrations.map((registration) => (
                            <tr key={registration.id}>
                              <td>{registration.session_code}</td>
                              <td>{registration.semester ?? "—"}</td>
                              <td><strong>{registration.subject_code}</strong><small>{registration.subject_name}</small></td>
                              <td>{registration.credit_override ?? registration.subject_credits ?? "—"}</td>
                              <td>{registration.elective_group_name ?? registration.requirement_type}</td>
                              <td><Badge tone={registration.status === "completed" ? "success" : registration.status === "registered" ? "info" : "neutral"}>{registration.status}</Badge></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    ) : <div className="students-360-empty">No subject registration records are available for this student.</div>}
                  </div>
                )}

                {activeTab === "attendance" && (
                  <div className="students-360-section">
                    <div className="students-360-stat-grid students-360-stat-grid-compact">
                      <div className="students-360-stat"><span>Attendance percentage</span><strong>{academicRecords?.attendance.summary.attendance_percentage == null ? "—" : `${academicRecords.attendance.summary.attendance_percentage}%`}</strong></div>
                      <div className="students-360-stat"><span>Attended</span><strong>{academicRecords?.attendance.summary.attended_classes ?? 0}</strong></div>
                      <div className="students-360-stat"><span>Absent</span><strong>{academicRecords?.attendance.summary.absent_classes ?? 0}</strong></div>
                      <div className="students-360-stat"><span>Total classes</span><strong>{academicRecords?.attendance.summary.total_classes ?? 0}</strong></div>
                    </div>
                    <div className="students-360-section-heading"><div><h3>Attendance by subject</h3><p>Present and late are counted as attended.</p></div></div>
                    {academicRecords?.attendance.by_subject.length ? (
                      <div className="students-360-table-wrap">
                        <table className="students-360-table">
                          <thead><tr><th>Semester</th><th>Subject</th><th>Attended</th><th>Absent</th><th>Total</th><th>Percentage</th></tr></thead>
                          <tbody>{academicRecords.attendance.by_subject.map((row) => (
                            <tr key={`${row.semester}-${row.subject_id}`}><td>{row.semester}</td><td><strong>{row.subject_code}</strong><small>{row.subject_name}</small></td><td>{row.attended_classes}</td><td>{row.absent_classes}</td><td>{row.total_classes}</td><td><Badge tone={row.attendance_percentage >= 75 ? "success" : "warning"}>{row.attendance_percentage.toFixed(1)}%</Badge></td></tr>
                          ))}</tbody>
                        </table>
                      </div>
                    ) : <div className="students-360-empty">No attendance has been recorded for this student.</div>}
                    <div className="students-360-section-heading"><div><h3>Recent attendance</h3><p>Latest 12 attendance entries.</p></div></div>
                    {academicRecords?.attendance.recent.length ? (
                      <div className="students-360-recent-list">{academicRecords.attendance.recent.map((row, index) => (
                        <div key={`${row.date}-${row.subject_code}-${index}`}><span>{row.date}</span><strong>{row.subject_code} · {row.subject_name}</strong><Badge tone={row.status === "present" || row.status === "late" ? "success" : "danger"}>{row.status}</Badge></div>
                      ))}</div>
                    ) : null}
                  </div>
                )}

                {activeTab === "results" && (
                  <div className="students-360-section">
                    <div className="students-360-gpa-banner">
                      <div><span>Cumulative Grade Point Average</span><strong>{academicRecords?.gpa.cgpa == null ? "Not available" : academicRecords.gpa.cgpa.toFixed(2)}</strong><small>{academicRecords?.gpa.total_credits ?? 0} credits included</small></div>
                      <FileText size={28} />
                    </div>
                    {!academicRecords?.gpa.available && (
                      <Alert tone="info">SGPA/CGPA will appear after subject-level results from published end-semester or supplementary examinations are available with configured grade points and programme credits. Older aggregate-only results are shown below but are not used to guess GPA.</Alert>
                    )}
                    {academicRecords?.gpa.semesters.map((semester) => (
                      <div className="students-360-semester" key={semester.semester}>
                        <div><strong>Semester {semester.semester}</strong><Badge tone="success">SGPA {semester.sgpa?.toFixed(2) ?? "—"}</Badge><span>{semester.credits} credits</span></div>
                        <div className="students-360-table-wrap">
                          <table className="students-360-table"><thead><tr><th>Subject</th><th>Credits</th><th>Grade</th><th>Grade points</th><th>Result</th></tr></thead>
                            <tbody>{semester.subjects.map((subject) => <tr key={subject.subject_id}><td><strong>{subject.subject_code}</strong><small>{subject.subject_name}</small></td><td>{subject.credits}</td><td>{subject.grade}</td><td>{subject.grade_points}</td><td><Badge tone={subject.result_status === "pass" ? "success" : "danger"}>{subject.result_status}</Badge></td></tr>)}</tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                    <div className="students-360-section-heading">
                      <div><h3>Published examination results</h3><p>Only published results are visible in this record.</p></div>
                      <div className="students-360-heading-actions">
                        <Badge tone="info">{academicRecords?.examinations.published_results.length ?? 0}</Badge>
                        <Button type="button" variant="secondary" size="sm" onClick={() => window.print()}>
                          <FileText size={14} /> Print transcript
                        </Button>
                      </div>
                    </div>
                    {academicRecords?.examinations.published_results.length ? (
                      <div className="students-360-table-wrap"><table className="students-360-table">
                        <thead><tr><th>Examination</th><th>Semester</th><th>Session</th><th>Score</th><th>Grade</th><th>Status</th><th>Version</th></tr></thead>
                        <tbody>{academicRecords.examinations.published_results.map((result) => <tr key={result.id}><td><strong>{result.exam_title}</strong><small>{result.exam_kind.replaceAll("_", " ")}</small></td><td>{result.semester}</td><td>{result.session ?? "—"}</td><td>{Number(result.obtained).toFixed(2)} / {Number(result.maximum).toFixed(2)}<small>{Number(result.percentage).toFixed(1)}%</small></td><td>{result.grade}</td><td><Badge tone={result.status === "pass" ? "success" : "danger"}>{result.status}</Badge></td><td>v{result.version}</td></tr>)}</tbody>
                      </table></div>
                    ) : <div className="students-360-empty">No published examination results are available.</div>}
                    {academicRecords?.examinations.history.length ? (
                      <div className="students-360-section-heading"><div><h3>Previous result versions</h3><p>Historical published result snapshots retained after republishing.</p></div></div>
                    ) : null}
                    {academicRecords?.examinations.history.length ? (
                      <div className="students-360-table-wrap"><table className="students-360-table"><thead><tr><th>Examination</th><th>Version</th><th>Score</th><th>Grade</th><th>Status</th><th>Computed</th></tr></thead><tbody>{academicRecords.examinations.history.map((row, index) => <tr key={`${String(row.exam_id)}-${String(row.version)}-${index}`}><td>{String(row.exam_title ?? "—")}</td><td>v{String(row.version)}</td><td>{String(row.total_obtained)} / {String(row.total_max)}<small>{String(row.percentage)}%</small></td><td>{String(row.grade)}</td><td>{String(row.result_status)}</td><td>{String(row.computed_at ?? "—")}</td></tr>)}</tbody></table></div>
                    ) : null}
                    <p className="students-360-method-note">GPA basis: {academicRecords?.gpa.basis}</p>
                  </div>
                )}
                {activeTab === "artifacts" && (canManageDocuments || canManageCertificates) && (
                  <StudentArtifactsPanel
                    studentId={detail.id}
                    canViewDocuments={canManageDocuments}
                    canEditDocuments={canEditDocuments}
                    canDownloadDocuments={canManage || hasPermissions(toRbacSubject(user), ["student_documents.download"])}
                    canViewCertificates={canManageCertificates}
                    canEditCertificates={canEditCertificates}
                    canDownloadCertificates={canManage || hasPermissions(toRbacSubject(user), ["student_certificates.download"])}
                    canAudit={canAuditStudentRecords}
                  />
                )}
              </>
            )}
          </div>
        ) : selectedProfileQuery.isError ? (
          <Alert tone="error">
            Unable to load this student profile. Please close the dialog and try again.
          </Alert>
        ) : (
          <p className="students-profile-loading" role="status" aria-live="polite">
            Loading student profile...
          </p>
        )}
      </Modal>
    </>
  );
};

export default StudentsPage;
