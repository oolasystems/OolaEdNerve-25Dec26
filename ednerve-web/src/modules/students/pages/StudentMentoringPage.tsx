import { OolaButton } from "../../../components";
import { useState } from "react";
import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../../../contexts/AuthContext";
import { hasPermissions, isInstitutionAdmin, toRbacSubject } from "../../../shared/lib/rbac";
import { DataTable } from "../../../shared/crud";
import type { DataTableColumn } from "../../../shared/crud";
import { Button } from "../../../shared/ui";
import apiClient from "../../../shared/lib/api-client";

type Assignment = {
  id: number; student_profile_id: number; student_name: string;
  registration_number: string | null; mentor_user_id: number;
  mentor_name: string; assignment_type: "gfm" | "tg" | "academic_mentor";
  starts_on: string; workload_limit: number | null;
};
type StudentOption = { id: number; name: string; registration_number: string | null };
type MentorOption = { id: number; name: string };
type Options = { students: StudentOption[]; mentors: MentorOption[] };
type Report = {
  assignments: Array<{ mentor_user_id: number; mentor_name: string; assignment_type: string; mentee_count: number }>;
  activities: Array<{ interaction_type: string; count: number }>;
  interventions: Array<{ status: string; count: number }>;
  alerts: {
    low_attendance: Array<{ student_profile_id: number; student_name: string; registration_number: string | null; attendance_percentage: number }>;
    low_performance: Array<{ student_profile_id: number; student_name: string; registration_number: string | null; exam_title: string; percentage: number }>;
  };
};
type RecordRow = {
  id: number; mentor_user_id: number; mentor_name: string; interaction_type: string;
  occurred_at: string; subject: string; notes: string; follow_up_action: string | null;
  follow_up_due_on: string | null; visibility: string;
};
type Guardian = {
  id: number; name: string; relationship: string; phone: string | null; email: string | null;
  address: string | null;
  is_primary: boolean; is_emergency_contact: boolean; contact_consent: boolean;
};
type Intervention = {
  id: number; student_profile_id: number; student_name: string; registration_number: string | null;
  category: string; severity: string; status: string; title: string; description: string;
  action_plan: string | null; review_due_on: string | null;
};

const SECTIONS = [
  ["assignments", "Mentor & Guardian Assignment"],
  ["records", "Student Mentoring Records"],
  ["progress", "Student Progress & Interventions"],
  ["reports", "Reports & Analytics"],
] as const;
type Section = (typeof SECTIONS)[number][0];
const roleLabel: Record<Assignment["assignment_type"], string> = {
  gfm: "Guardian Faculty Member (GFM)",
  tg: "Teacher Guardian (TG)",
  academic_mentor: "Academic Mentor",
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="form-group"><span className="form-label">{label}</span>{children}</label>;
}

export default function StudentMentoringPage() {
  const auth = useAuth();
  const user = auth.user;
  const canManage = isInstitutionAdmin(user) || hasPermissions(toRbacSubject(user), ["mentoring.manage"]);
  const queryClient = useQueryClient();
  const [section, setSection] = useState<Section>("assignments");
  const [studentId, setStudentId] = useState("");
  const [reassigning, setReassigning] = useState<Assignment | null>(null);
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null);

  const optionsQuery = useQuery({
    queryKey: ["student-mentoring", "options"],
    queryFn: async () => (await apiClient.get<Options>("/mentoring/options")).data,
  });
  const assignmentsQuery = useQuery({
    queryKey: ["student-mentoring", "assignments"],
    queryFn: async () => (await apiClient.get<{ assignments: Assignment[] }>("/mentoring/assignments")).data.assignments,
  });
  const reportQuery = useQuery({
    queryKey: ["student-mentoring", "reports"],
    queryFn: async () => (await apiClient.get<Report>("/mentoring/reports")).data,
  });
  const recordsQuery = useQuery({
    queryKey: ["student-mentoring", "records", studentId],
    queryFn: async () => (await apiClient.get<{ records: { data: RecordRow[] } }>(`/students/${studentId}/mentoring-records`)).data.records.data,
    enabled: Boolean(studentId) && section === "records",
  });
  const guardiansQuery = useQuery({
    queryKey: ["student-mentoring", "guardians", studentId],
    queryFn: async () => (await apiClient.get<{ guardians: Guardian[] }>(`/students/${studentId}/guardians`)).data.guardians,
    enabled: Boolean(studentId) && section === "assignments",
  });
  const interventionsQuery = useQuery({
    queryKey: ["student-mentoring", "interventions"],
    queryFn: async () => (await apiClient.get<{ interventions: { data: Intervention[] } }>("/mentoring/interventions")).data.interventions.data,
    enabled: section === "progress",
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["student-mentoring"] }),
      queryClient.invalidateQueries({ queryKey: ["students"] }),
    ]);
  };
  const mutation = useMutation({
    mutationFn: async ({ url, method = "post", data }: { url: string; method?: "post" | "patch"; data: Record<string, unknown> }) =>
      (await apiClient.request({ url, method, data })).data,
    onSuccess: async () => {
      toast.success("Mentoring information saved.");
      await invalidate();
      setReassigning(null);
      setEditingGuardian(null);
    },
    onError: () => toast.error("Could not save this change. Check the details and your permissions."),
  });

  const assignments = assignmentsQuery.data ?? [];
  const options = optionsQuery.data ?? { students: [], mentors: [] };
  const report = reportQuery.data;
  const activeAllocations = report?.assignments.reduce((sum, item) => sum + Number(item.mentee_count), 0) ?? 0;
  const interactions = report?.activities.reduce((sum, item) => sum + Number(item.count), 0) ?? 0;
  const openInterventions = report?.interventions.filter((item) => ["open", "in_progress"].includes(item.status))
    .reduce((sum, item) => sum + Number(item.count), 0) ?? 0;
  const alertCount = (report?.alerts.low_attendance.length ?? 0) + (report?.alerts.low_performance.length ?? 0);
  const canWriteSelectedRecords = canManage || assignments.some((assignment) =>
    assignment.student_profile_id === Number(studentId) && assignment.mentor_user_id === user?.id
  );

  const assignmentColumns: DataTableColumn<Assignment>[] = [
    { key: "student", header: "Student", render: (row) => <div className="institution-name-cell"><div><strong>{row.student_name}</strong><span>{row.registration_number || "Registration not recorded"}</span></div></div> },
    { key: "mentor", header: "Assigned faculty", render: (row) => row.mentor_name },
    { key: "role", header: "Mentor role", render: (row) => roleLabel[row.assignment_type] },
    { key: "since", header: "Assigned since", render: (row) => row.starts_on },
    { key: "workload", header: "Mentee limit", align: "right", render: (row) => row.workload_limit ?? "—" },
    ...(canManage ? [{ key: "action", header: "", align: "right" as const, render: (row: Assignment) =>
      <Button size="sm" variant="outline" onClick={() => { setReassigning(row); setSection("assignments"); }}>
        Reassign
      </Button> }] : []),
  ];
  const recordColumns: DataTableColumn<RecordRow>[] = [
    { key: "date", header: "Date and time", render: (row) => new Date(row.occurred_at).toLocaleString() },
    { key: "type", header: "Interaction", render: (row) => row.interaction_type[0].toUpperCase() + row.interaction_type.slice(1) },
    { key: "subject", header: "Topic", render: (row) => row.subject },
    { key: "notes", header: "Staff notes", render: (row) => row.notes },
    { key: "mentor", header: "Recorded by", render: (row) => row.mentor_name },
    { key: "followup", header: "Follow-up", render: (row) => row.follow_up_action ? <>{row.follow_up_action}{row.follow_up_due_on && <span> · Due {row.follow_up_due_on}</span>}</> : "—" },
  ];
  const interventionColumns: DataTableColumn<Intervention>[] = [
    { key: "student", header: "Student", render: (row) => <div className="institution-name-cell"><div><strong>{row.student_name}</strong><span>{row.registration_number || "Registration not recorded"}</span></div></div> },
    { key: "title", header: "Intervention", render: (row) => <div><strong>{row.title}</strong><span>{row.category}</span></div> },
    { key: "severity", header: "Priority", render: (row) => row.severity[0].toUpperCase() + row.severity.slice(1) },
    { key: "review", header: "Review date", render: (row) => row.review_due_on || "Not scheduled" },
    { key: "status", header: "Status", render: (row) => canManage ?
      <select aria-label={`Update status for ${row.title}`} className="form-control" value={row.status}
        onChange={(event) => mutation.mutate({ url: `/mentoring/interventions/${row.id}`, method: "patch", data: { status: event.target.value } })}>
        {["open", "in_progress", "resolved", "closed"].map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
      </select> : row.status.replace("_", " ") },
  ];

  return (
    <div className="ds-stack">
      <section className="summary-metrics-grid" aria-label="Mentoring summary">
        {[
          ["Active Mentor Allocations", activeAllocations],
          ["Recorded Interactions", interactions],
          ["Open Interventions", openInterventions],
          ["Progress Alerts", alertCount],
        ].map(([label, value]) => <article className="dashboard-metric-card" key={label}>
          <div className="dashboard-metric-details"><span className="dashboard-metric-title">{label}</span><h2>{value}</h2></div>
        </article>)}
      </section>

      <nav className="tabs-list" role="tablist" aria-label="Student Mentoring sections">
        {SECTIONS.map(([key, label]) => <OolaButton key={key} type="button" role="tab" aria-selected={section === key}
          onClick={() => setSection(key)}>{label}</OolaButton>)}
      </nav>

      {optionsQuery.isError && <div role="alert" className="alert alert--error">Mentoring options could not be loaded. Verify your permissions and try again.</div>}

      {section === "assignments" && <section role="tabpanel" aria-label="Mentor and guardian assignment" className="surface-card surface-card--padded">
        <div className="institution-details-section-heading"><div><h3>Mentor & Guardian Assignment</h3><p>Assign GFM, TG and Academic Mentors. Reassignment preserves previous assignment history.</p></div></div>
        {canManage && <form className="institution-form-grid surface-card surface-card--padded" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          mutation.mutate({ url: "/mentoring/assignments", data: {
            student_profile_id: Number(form.get("student") ?? reassigning?.student_profile_id), mentor_user_id: Number(form.get("mentor")),
            assignment_type: form.get("role"), starts_on: form.get("starts_on"),
            workload_limit: Number(form.get("limit")),
          } });
          event.currentTarget.reset();
        }}>
          <Field label="Student"><select className="form-control" name="student" required defaultValue={reassigning?.student_profile_id ?? ""} disabled={Boolean(reassigning)}>
            <option value="">Choose a student</option>{options.students.map((student) => <option key={student.id} value={student.id}>{student.name}{student.registration_number ? ` · ${student.registration_number}` : ""}</option>)}
          </select></Field>
          <Field label="Faculty mentor"><select className="form-control" name="mentor" required defaultValue={reassigning?.mentor_user_id ?? ""}>
            <option value="">Choose faculty</option>{options.mentors.map((mentor) => <option key={mentor.id} value={mentor.id}>{mentor.name}</option>)}
          </select></Field>
          <Field label="Mentor role"><select className="form-control" name="role" required defaultValue={reassigning?.assignment_type ?? "tg"}>
            <option value="gfm">Guardian Faculty Member (GFM)</option><option value="tg">Teacher Guardian (TG)</option><option value="academic_mentor">Academic Mentor</option>
          </select></Field>
          <Field label="Start date"><input className="form-control" type="date" name="starts_on" required defaultValue={new Date().toISOString().slice(0, 10)} /></Field>
          <Field label="Maximum mentees"><input className="form-control" type="number" name="limit" min="1" max="500" defaultValue={reassigning?.workload_limit ?? 50} /></Field>
          <div className="btn-group"><Button type="submit" loading={mutation.isPending}>{reassigning ? "Save reassignment" : "Assign mentor"}</Button>
            {reassigning && <Button variant="outline" onClick={() => setReassigning(null)}>Cancel</Button>}</div>
        </form>}
        <DataTable columns={assignmentColumns} rows={assignments} rowKey={(row) => row.id}
          loading={assignmentsQuery.isLoading} error={assignmentsQuery.isError ? "Assignments could not be loaded." : null}
          emptyMessage="No active mentor assignments yet." />

        <div className="surface-card surface-card--padded">
          <div className="institution-details-section-heading"><div><h3>Guardian contacts</h3><p>Guardian details are contact records and do not grant portal access.</p></div></div>
          <Field label="Student"><select className="form-control" value={studentId} onChange={(event) => { setStudentId(event.target.value); setEditingGuardian(null); }}>
            <option value="">Choose a student</option>{options.students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
          </select></Field>
          {studentId && <DataTable<Guardian>
            columns={[
              { key: "name", header: "Guardian", render: (row) => <div><strong>{row.name}</strong><span>{row.relationship}</span></div> },
              { key: "phone", header: "Phone", render: (row) => row.phone || "—" },
              { key: "email", header: "Email", render: (row) => row.email || "—" },
              { key: "flags", header: "Contact details", render: (row) => [row.is_primary && "Primary", row.is_emergency_contact && "Emergency", row.contact_consent && "Consent recorded"].filter(Boolean).join(" · ") || "—" },
              ...(canManage ? [{ key: "edit", header: "", align: "right" as const, render: (row: Guardian) => <Button size="sm" variant="outline" onClick={() => setEditingGuardian(row)}>Edit</Button> }] : []),
            ]}
            rows={guardiansQuery.data ?? []} rowKey={(row) => row.id} loading={guardiansQuery.isLoading}
            error={guardiansQuery.isError ? "Guardian contacts could not be loaded." : null}
            emptyMessage="No guardian contacts recorded for this student." />}
          {studentId && canManage && <form className="institution-form-grid surface-card surface-card--padded" onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            mutation.mutate({ url: `/students/${studentId}/guardians`, data: {
              ...(editingGuardian ? { id: editingGuardian.id } : {}),
              name: form.get("name"), relationship: form.get("relationship"), phone: form.get("phone"),
              email: form.get("email"), address: form.get("address"), is_primary: form.get("is_primary") === "on",
              is_emergency_contact: form.get("emergency") === "on", contact_consent: form.get("consent") === "on",
            } });
            event.currentTarget.reset();
          }}>
            <Field label="Guardian name"><input name="name" className="form-control" required defaultValue={editingGuardian?.name ?? ""} /></Field>
            <Field label="Relationship"><input name="relationship" className="form-control" required placeholder="Parent, guardian..." defaultValue={editingGuardian?.relationship ?? ""} /></Field>
            <Field label="Phone"><input name="phone" className="form-control" defaultValue={editingGuardian?.phone ?? ""} /></Field>
            <Field label="Email"><input name="email" type="email" className="form-control" defaultValue={editingGuardian?.email ?? ""} /></Field>
            <Field label="Address"><input name="address" className="form-control" defaultValue={editingGuardian?.address ?? ""} /></Field>
            <label className="institution-toggle-row"><input name="is_primary" type="checkbox" defaultChecked={editingGuardian?.is_primary} /> Primary contact</label>
            <label className="institution-toggle-row"><input name="emergency" type="checkbox" defaultChecked={editingGuardian?.is_emergency_contact} /> Emergency contact</label>
            <label className="institution-toggle-row"><input name="consent" type="checkbox" defaultChecked={editingGuardian?.contact_consent} /> Consent to contact recorded</label>
            <div className="btn-group"><Button type="submit" loading={mutation.isPending}>{editingGuardian ? "Update guardian" : "Add guardian"}</Button>
              {editingGuardian && <Button variant="outline" onClick={() => setEditingGuardian(null)}>Cancel</Button>}</div>
          </form>}
          {!canManage && studentId && <p className="form-hint">Guardian contact changes require mentoring management permission.</p>}
        </div>
      </section>}

      {section === "records" && <section role="tabpanel" aria-label="Student mentoring records" className="surface-card surface-card--padded">
        <div className="institution-details-section-heading"><div><h3>Student Mentoring Records</h3><p>Log meetings and interactions, review notes and follow-up actions.</p></div></div>
        <Field label="Student"><select className="form-control mentoring-student-picker" value={studentId} onChange={(event) => setStudentId(event.target.value)}>
          <option value="">Choose a student</option>{options.students.map((student) => <option key={student.id} value={student.id}>{student.name}{student.registration_number ? ` · ${student.registration_number}` : ""}</option>)}
        </select></Field>
        {studentId && canWriteSelectedRecords && <form className="institution-form-grid surface-card surface-card--padded" onSubmit={(event) => {
          event.preventDefault(); const form = new FormData(event.currentTarget);
          mutation.mutate({ url: `/students/${studentId}/mentoring-records`, data: {
            mentor_user_id: Number(form.get("mentor_user_id")), interaction_type: form.get("interaction_type"),
            occurred_at: form.get("occurred_at"), subject: form.get("subject"), notes: form.get("notes"),
            follow_up_action: form.get("follow_up_action"), follow_up_due_on: form.get("follow_up_due_on"),
          } }); event.currentTarget.reset();
        }}>
          <Field label="Interaction type"><select className="form-control" name="interaction_type"><option value="meeting">Meeting</option><option value="call">Call</option><option value="email">Email</option><option value="other">Other</option></select></Field>
          <Field label="Date and time"><input className="form-control" type="datetime-local" name="occurred_at" required /></Field>
          <Field label="Topic"><input className="form-control" name="subject" required maxLength={180} /></Field>
          <Field label="Assigned mentor"><select name="mentor_user_id" className="form-control" required defaultValue={String(user?.id ?? "")}>
            <option value="">Choose assigned mentor</option>{assignments.filter((assignment) => assignment.student_profile_id === Number(studentId)).map((assignment) =>
              <option key={`${assignment.id}-${assignment.mentor_user_id}`} value={assignment.mentor_user_id}>{assignment.mentor_name} · {roleLabel[assignment.assignment_type]}</option>)}
          </select></Field>
          <Field label="Follow-up due"><input className="form-control" type="date" name="follow_up_due_on" /></Field>
          <Field label="Meeting notes"><textarea className="form-control" name="notes" required rows={3} /></Field>
          <Field label="Follow-up action"><textarea className="form-control" name="follow_up_action" rows={2} /></Field>
          <div className="btn-group"><Button type="submit" loading={mutation.isPending}>Save mentoring record</Button></div>
        </form>}
        {studentId && <DataTable columns={recordColumns} rows={recordsQuery.data ?? []} rowKey={(row) => row.id}
          loading={recordsQuery.isLoading} error={recordsQuery.isError ? "Mentoring history could not be loaded." : null}
          emptyMessage="No mentoring interactions recorded for this student." />}
        {studentId && !canWriteSelectedRecords && <p className="form-hint">Only an assigned mentor or a user with mentoring management permission can add meeting records.</p>}
      </section>}

      {section === "progress" && <section role="tabpanel" aria-label="Student progress and interventions" className="surface-card surface-card--padded">
        <div className="institution-details-section-heading"><div><h3>Student Progress & Interventions</h3><p>Review attendance and published-result alerts, then track an intervention plan.</p></div></div>
        <p className="form-hint">Progress alerts are review prompts: attendance below 75% or a published result below 40%. They do not create an intervention automatically.</p>
        <DataTable columns={[
          { key: "student", header: "Student", render: (row) => <div><strong>{row.student_name}</strong><span>{row.registration_number || "Registration not recorded"}</span></div> },
          { key: "alert", header: "Progress alert", render: () => "Attendance below threshold" },
          { key: "evidence", header: "Attendance", align: "right", render: (row) => `${row.attendance_percentage}%` },
        ]} rows={report?.alerts.low_attendance ?? []} rowKey={(row) => `att-${row.student_profile_id}`}
          loading={reportQuery.isLoading} error={reportQuery.isError ? "Attendance alerts could not be loaded." : null}
          emptyMessage="No low-attendance alerts." />
        <DataTable columns={[
          { key: "student", header: "Student", render: (row) => <div><strong>{row.student_name}</strong><span>{row.registration_number || "Registration not recorded"}</span></div> },
          { key: "alert", header: "Progress alert", render: (row) => `Low published result · ${row.exam_title}` },
          { key: "evidence", header: "Result", align: "right", render: (row) => `${row.percentage}%` },
        ]} rows={report?.alerts.low_performance ?? []} rowKey={(row) => `result-${row.student_profile_id}-${row.exam_title}`}
          loading={reportQuery.isLoading} error={reportQuery.isError ? "Result alerts could not be loaded." : null}
          emptyMessage="No low-result alerts." />
        {canManage && <form className="institution-form-grid surface-card surface-card--padded" onSubmit={(event) => {
          event.preventDefault(); const form = new FormData(event.currentTarget);
          mutation.mutate({ url: "/mentoring/interventions", data: {
            student_profile_id: Number(form.get("student_profile_id")), category: form.get("category"),
            severity: form.get("severity"), title: form.get("title"), description: form.get("description"),
            action_plan: form.get("action_plan"), review_due_on: form.get("review_due_on"),
          } }); event.currentTarget.reset();
        }}>
          <h3>Open an intervention</h3>
          <Field label="Student"><select className="form-control" name="student_profile_id" required defaultValue="">
            <option value="">Choose a student</option>{options.students.map((student) => <option key={student.id} value={student.id}>{student.name}{student.registration_number ? ` · ${student.registration_number}` : ""}</option>)}
          </select></Field>
          <Field label="Intervention area"><select name="category" className="form-control"><option value="academic">Academic</option><option value="attendance">Attendance</option><option value="wellbeing">Wellbeing</option><option value="conduct">Conduct</option><option value="other">Other</option></select></Field>
          <Field label="Priority"><select name="severity" className="form-control"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></Field>
          <Field label="Review date"><input type="date" name="review_due_on" className="form-control" /></Field>
          <Field label="Title"><input name="title" className="form-control" required maxLength={180} /></Field>
          <Field label="Description"><textarea name="description" className="form-control" required rows={2} /></Field>
          <Field label="Action plan"><textarea name="action_plan" className="form-control" rows={2} /></Field>
          <div className="btn-group"><Button type="submit" loading={mutation.isPending}>Create intervention</Button></div>
        </form>}
        <div className="institution-details-section-heading"><div><h3>Intervention tracker</h3></div></div>
        <DataTable columns={interventionColumns} rows={interventionsQuery.data ?? []} rowKey={(row) => row.id}
          loading={interventionsQuery.isLoading} error={interventionsQuery.isError ? "Interventions could not be loaded." : null}
          emptyMessage="No interventions are currently tracked." />
      </section>}

      {section === "reports" && <section role="tabpanel" aria-label="Reports and analytics" className="surface-card surface-card--padded">
        <div className="institution-details-section-heading"><div><h3>Reports & Analytics</h3><p>Faculty-wise mentee allocation, mentoring activity and current progress alerts.</p></div></div>
        <h3>Faculty-wise mentee assignments</h3>
        <DataTable columns={[
          { key: "faculty", header: "Faculty member", render: (row) => row.mentor_name },
          { key: "role", header: "Mentor role", render: (row) => roleLabel[row.assignment_type as Assignment["assignment_type"]] ?? row.assignment_type },
          { key: "count", header: "Active mentees", align: "right", render: (row) => row.mentee_count },
        ]} rows={report?.assignments ?? []} rowKey={(row) => `${row.mentor_user_id}-${row.assignment_type}`}
          loading={reportQuery.isLoading} error={reportQuery.isError ? "Assignment analytics could not be loaded." : null}
          emptyMessage="No active mentor allocations to report." />
        <h3>Mentoring activity</h3>
        <DataTable columns={[
          { key: "type", header: "Interaction type", render: (row) => row.interaction_type[0].toUpperCase() + row.interaction_type.slice(1) },
          { key: "count", header: "Recorded interactions", align: "right", render: (row) => row.count },
        ]} rows={report?.activities ?? []} rowKey={(row) => row.interaction_type}
          loading={reportQuery.isLoading} error={reportQuery.isError ? "Activity analytics could not be loaded." : null}
          emptyMessage="No mentoring activity recorded yet." />
        <h3>Progress alert summary</h3>
        <DataTable columns={[
          { key: "alert", header: "Alert category", render: (row) => row.label },
          { key: "count", header: "Students requiring review", align: "right", render: (row) => row.count },
        ]} rows={[
          { label: "Attendance below 75%", count: report?.alerts.low_attendance.length ?? 0 },
          { label: "Published result below 40%", count: report?.alerts.low_performance.length ?? 0 },
        ]} rowKey={(row) => row.label} />
      </section>}
    </div>
  );
}
