import { useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { externalExaminerService } from "../../../shared/services/external-examiner-service";
import { academicService } from "../../../shared/services/academic-service";
import { examinationService } from "../../../shared/services/examination-service";
import type {
  Examiner,
  ExaminerProfileInput,
} from "../../../shared/types/external-examiner";
import { Button, Select } from "../../../shared/ui";
import { OolaTabs } from "../../../components";
const inputClass =
  "w-full rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm";
const buttonClass =
  "rounded-md border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--muted)]";

const assignmentPlaceholders: Record<string, string> = {
  title: "e.g. B.Tech Practical Examination – May 2027",
  programme: "e.g. B.Tech Computer Engineering",
  department: "e.g. Computer Engineering",
  scheduled_date: "Select examination date",
  start_time: "Select start time",
  end_time: "Select end time",
  venue: "e.g. Engineering Block, Lab 204",
  candidate_count: "e.g. 40",
  honorarium: "e.g. 5000",
  ta_amount: "e.g. 1200",
  da_amount: "e.g. 800",
  other_expenses: "e.g. 0",
};

const formatExamDate = (value?: string | null) => {
  if (!value) return "—";
  const datePart = value.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
};

const assignmentTitle = (
  assessmentType: string,
  programme: string,
  date: string,
) => {
  const type = assessmentType.charAt(0).toUpperCase() + assessmentType.slice(1);
  const dateLabel = date ? formatExamDate(date) : "Scheduled Examination";
  return `${programme || "Programme"} ${type} Examination – ${dateLabel}`;
};

export default function ExternalExaminerManagementPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["external-examiners"],
    queryFn: () => externalExaminerService.list(),
  });
  const [tab, setTab] = useState<"directory" | "assignments">("directory");
  const programmesQuery = useQuery({
    queryKey: ["external-examiner-assignment-programmes"],
    queryFn: async () =>
      (await examinationService.getReferenceData()).programmes,
    enabled: tab === "assignments",
  });
  const academicUnitsQuery = useQuery({
    queryKey: ["external-examiner-assignment-academic-units"],
    queryFn: async () =>
      (await academicService.getAcademicUnits()).academic_units,
    enabled: tab === "assignments",
  });
  const [invite, setInvite] = useState({
    name: "",
    email: "",
    role_code: "external_examiner" as "external_examiner" | "visiting_faculty",
  });
  const invitation = useMutation({
    mutationFn: () => externalExaminerService.inviteExternalPerson(invite),
    onSuccess: () => {
      toast.success("Portal invitation sent");
      setInvite({ name: "", email: "", role_code: "external_examiner" });
    },
    onError: () =>
      toast.error(
        "Invitation could not be sent. Check email configuration and permissions.",
      ),
  });
  const [examiner, setExaminer] = useState({
    examiner_type: "external",
    name: "",
    email: "",
    phone: "",
    designation: "",
    organisation: "",
    department: "",
    expertise: "",
    qualification: "",
  });
  const [assignment, setAssignment] = useState({
    examiner_id: "",
    assessment_type: "practical",
    title: "",
    programme: "",
    department: "",
    scheduled_date: "",
    start_time: "",
    end_time: "",
    venue: "",
    candidate_count: "0",
    honorarium: "0",
    ta_amount: "0",
    da_amount: "0",
    other_expenses: "0",
  });
  const mutate = useMutation({
    mutationFn: async () =>
      tab === "directory"
        ? externalExaminerService.createExaminer(examiner)
        : externalExaminerService.createAssignment({
            ...assignment,
            title: assignmentTitle(
              assignment.assessment_type,
              assignment.programme,
              assignment.scheduled_date,
            ),
            examiner_id: Number(assignment.examiner_id),
            candidate_count: Number(assignment.candidate_count),
            honorarium: Number(assignment.honorarium),
            ta_amount: Number(assignment.ta_amount),
            da_amount: Number(assignment.da_amount),
            other_expenses: Number(assignment.other_expenses),
          }),
    onSuccess: async () => {
      toast.success(
        tab === "directory" ? "Examiner saved" : "Assignment created",
      );
      await qc.invalidateQueries({ queryKey: ["external-examiners"] });
      setExaminer({
        examiner_type: "external",
        name: "",
        email: "",
        phone: "",
        designation: "",
        organisation: "",
        department: "",
        expertise: "",
        qualification: "",
      });
      setAssignment({ ...assignment, title: "", scheduled_date: "" });
    },
    onError: () =>
      toast.error("Unable to save. Check the entered details and permissions."),
  });
  const action = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) =>
      externalExaminerService.transition(id, action),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["external-examiners"] }),
    onError: () =>
      toast.error("The requested workflow action was not accepted."),
  });
  const claimAction = useMutation({
    mutationFn: ({ id, claim_status }: { id: number; claim_status: string }) =>
      externalExaminerService.updateClaim(id, { claim_status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["external-examiners"] }),
    onError: () => toast.error("The claim status could not be updated."),
  });
  const verifyProfile = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: number;
      decision: "verified" | "return";
    }) => externalExaminerService.verifyExternalProfile(id, decision),
    onSuccess: async () => {
      toast.success("Profile verification updated");
      await qc.invalidateQueries({ queryKey: ["external-examiners"] });
    },
    onError: () => toast.error("Unable to update profile verification."),
  });
  const deactivate = useMutation({
    mutationFn: (id: number) => externalExaminerService.deactivateExaminer(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["external-examiners"] }),
    onError: () => toast.error("Unable to deactivate examiner."),
  });
  const [editingAssignment, setEditingAssignment] = useState<number | null>(
    null,
  );
  const updateAssignment = useMutation({
    mutationFn: () => {
      if (!editingAssignment) throw new Error("No assignment selected");
      return externalExaminerService.updateAssignment(editingAssignment, {
        examiner_id: Number(assignment.examiner_id),
        assessment_type: assignment.assessment_type,
        title: assignmentTitle(
          assignment.assessment_type,
          assignment.programme,
          assignment.scheduled_date,
        ),
        programme: assignment.programme || null,
        department: assignment.department || null,
        scheduled_date: assignment.scheduled_date || null,
        start_time: assignment.start_time || null,
        end_time: assignment.end_time || null,
        venue: assignment.venue || null,
        candidate_count: Number(assignment.candidate_count),
        honorarium: Number(assignment.honorarium),
        ta_amount: Number(assignment.ta_amount),
        da_amount: Number(assignment.da_amount),
        other_expenses: Number(assignment.other_expenses),
      });
    },
    onSuccess: async () => {
      toast.success("Appointment updated");
      setEditingAssignment(null);
      await qc.invalidateQueries({ queryKey: ["external-examiners"] });
    },
    onError: () =>
      toast.error(
        "Unable to update appointment. Check its schedule and terms.",
      ),
  });
  const [editingExaminer, setEditingExaminer] = useState<Examiner | null>(null);
  const [viewingExaminer, setViewingExaminer] = useState<Examiner | null>(null);
  const [editForm, setEditForm] = useState<ExaminerProfileInput | null>(null);
  const updateExaminer = useMutation({
    mutationFn: () => {
      if (!editingExaminer || !editForm) {
        throw new Error("No examiner selected");
      }
      return externalExaminerService.updateExaminer(
        editingExaminer.id,
        editForm,
      );
    },
    onSuccess: async () => {
      toast.success("Examiner details updated");
      setEditingExaminer(null);
      setEditForm(null);
      await qc.invalidateQueries({ queryKey: ["external-examiners"] });
    },
    onError: () =>
      toast.error(
        "Unable to update examiner details. Check email uniqueness and permissions.",
      ),
  });
  const openEdit = (record: Examiner) => {
    setEditingExaminer(record);
    setEditForm({
      name: record.name ?? "",
      email: record.email ?? "",
      phone: record.phone ?? "",
      designation: record.designation ?? "",
      organisation: record.organisation ?? "",
      department: record.department ?? "",
      qualification: record.qualification ?? "",
      expertise: record.expertise ?? "",
      city: record.city ?? "",
      state: record.state ?? "",
      country: record.country ?? "India",
    });
  };
  const data = query.data;
  return (
    <main className="examiner-page examiner-page--compact-tabs">
      <OolaTabs
        ariaLabel="External examiner sections"
        value={tab}
        onChange={(value) => setTab(value as "directory" | "assignments")}
        tabs={[
          { id: "directory", label: "Examiner Directory" },
          { id: "assignments", label: "Assignments & Claims" },
        ]}
      />
      {tab === "directory" ? (
        <section className="examiner-panel space-y-4">
          <h2 className="font-semibold">Add examiner</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Select
              className={inputClass}
              value={examiner.examiner_type}
              onChange={(e) =>
                setExaminer({ ...examiner, examiner_type: e.target.value })
              }
            >
              <option value="external">External</option>
              <option value="internal">Internal</option>
            </Select>
            {(
              [
                "name",
                "email",
                "phone",
                "designation",
                "organisation",
                "department",
                "qualification",
                "expertise",
              ] as const
            ).map((k) => (
              <input
                key={k}
                className={inputClass}
                placeholder={k
                  .replaceAll("_", " ")
                  .replace(/^./, (c) => c.toUpperCase())}
                value={examiner[k]}
                onChange={(e) =>
                  setExaminer({ ...examiner, [k]: e.target.value })
                }
              />
            ))}
          </div>
          <Button
            className={buttonClass}
            disabled={mutate.isPending || !examiner.name || !examiner.email}
            onClick={() =>
              editingAssignment ? updateAssignment.mutate() : mutate.mutate()
            }
           variant="outline">
            Save examiner
          </Button>
          <div className="space-y-3 rounded-md border border-[var(--border)] p-3">
            <h3 className="font-medium">
              Shared external-person portal invitation
            </h3>
            <p className="text-xs text-[var(--muted-foreground)]">
              Invite an external examiner or visiting faculty member. The person
              receives a secure, single-use activation link.
            </p>
            <div className="grid gap-2 md:grid-cols-3">
              <input
                className={inputClass}
                placeholder="Full name"
                value={invite.name}
                onChange={(e) => setInvite({ ...invite, name: e.target.value })}
              />
              <input
                className={inputClass}
                type="email"
                placeholder="Email"
                value={invite.email}
                onChange={(e) =>
                  setInvite({ ...invite, email: e.target.value })
                }
              />
              <Select
                className={inputClass}
                value={invite.role_code}
                onChange={(e) =>
                  setInvite({
                    ...invite,
                    role_code: e.target.value as
                      | "external_examiner"
                      | "visiting_faculty",
                  })
                }
              >
                <option value="external_examiner">External Examiner</option>
                <option value="visiting_faculty">
                  External & Visiting Faculty
                </option>
              </Select>
            </div>
            <Button
              className={buttonClass}
              disabled={invitation.isPending || !invite.name || !invite.email}
              onClick={() => invitation.mutate()}
             variant="outline">
              {invitation.isPending ? "Sending…" : "Send portal invitation"}
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Name</th>
                  <th className="p-2">Type</th>
                  <th className="p-2">Email</th>
                  <th className="p-2">Organisation</th>
                  <th className="p-2">Assignments</th>
                  <th className="p-2">Profile verification</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.examiners.map((e) => (
                  <tr className="border-b" key={e.id}>
                    <td className="p-2">{e.name}</td>
                    <td className="p-2 capitalize">{e.examiner_type}</td>
                    <td className="p-2">{e.email}</td>
                    <td className="p-2">{e.organisation || "—"}</td>
                    <td className="p-2">{e.assignments_count ?? 0}</td>
                    <td className="p-2">
                      {e.external_person?.verified_at ? "Verified" : "Pending"}
                      {e.external_person?.id &&
                        !e.external_person?.verified_at && (
                          <Button
                            className={`${buttonClass} ml-2`}
                            disabled={verifyProfile.isPending}
                            onClick={() =>
                              verifyProfile.mutate({
                                id: e.external_person!.id,
                                decision: "verified",
                              })
                            }
                          >
                            Verify
                          </Button>
                        )}
                    </td>
                    <td className="p-2">
                      {e.is_active ? "Active" : "Inactive"}
                    </td>
                    <td className="p-2">
                      <div className="examiner-row-actions">
                        <Button
                          type="button"
                          className="examiner-icon-button"
                          onClick={() => setViewingExaminer(e)}
                          title="View examiner"
                          aria-label={`View ${e.name}`}
                         variant="ghost">
                          <Eye size={18} aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          className="examiner-icon-button"
                          onClick={() => openEdit(e)}
                          title="Edit examiner"
                          aria-label={`Edit ${e.name}`}
                         variant="ghost">
                          <Pencil size={18} aria-hidden="true" />
                        </Button>
                        {e.is_active ? (
                          <Button
                            type="button"
                            className="examiner-icon-button examiner-icon-button-danger"
                            onClick={() => deactivate.mutate(e.id)}
                            disabled={deactivate.isPending}
                            title="Deactivate examiner"
                            aria-label={`Deactivate ${e.name}`}
                           variant="ghost">
                            <Trash2 size={18} aria-hidden="true" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            className="examiner-icon-button"
                            onClick={() =>
                              externalExaminerService
                                .updateExaminer(e.id, { is_active: true })
                                .then(() =>
                                  qc.invalidateQueries({
                                    queryKey: ["external-examiners"],
                                  }),
                                )
                                .catch(() =>
                                  toast.error("Unable to activate examiner."),
                                )
                            }
                            title="Activate examiner"
                            aria-label={`Activate ${e.name}`}
                           variant="ghost">
                            <span aria-hidden="true">↻</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="examiner-panel space-y-4">
          <h2 className="font-semibold">
            {editingAssignment
              ? "Edit assessment assignment"
              : "Create assessment assignment"}
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Select
              className={inputClass}
              value={assignment.examiner_id}
              onChange={(e) =>
                setAssignment({ ...assignment, examiner_id: e.target.value })
              }
            >
              <option value="">Select examiner</option>
              {data?.examiners
                .filter((e) => e.is_active)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.examiner_type})
                  </option>
                ))}
            </Select>
            <Select
              className={inputClass}
              value={assignment.assessment_type}
              onChange={(e) =>
                setAssignment({
                  ...assignment,
                  assessment_type: e.target.value,
                })
              }
            >
              {["practical", "project", "viva", "dissertation", "other"].map(
                (x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ),
              )}
            </Select>
            <Select
              className={inputClass}
              value={assignment.programme}
              onChange={(e) => {
                const selected = programmesQuery.data?.find(
                  (p) => p.name === e.target.value,
                );
                setAssignment({
                  ...assignment,
                  programme: e.target.value,
                  department:
                    selected?.academic_unit?.name ?? assignment.department,
                });
              }}
              aria-label="Programme"
            >
              <option value="">Select programme</option>
              {programmesQuery.data
                ?.filter((p) => p.status === "active")
                .map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.code})
                  </option>
                ))}
            </Select>
            <Select
              className={inputClass}
              value={assignment.department}
              onChange={(e) =>
                setAssignment({ ...assignment, department: e.target.value })
              }
              aria-label="Department / Academic Unit"
            >
              <option value="">Select department / academic unit</option>
              {academicUnitsQuery.data
                ?.filter((unit) => unit.status === "active")
                .map((unit) => (
                  <option key={unit.id} value={unit.name}>
                    {unit.name} ({unit.code})
                  </option>
                ))}
            </Select>
            {(
              [
                "scheduled_date",
                "start_time",
                "end_time",
                "venue",
                "candidate_count",
                "honorarium",
                "ta_amount",
                "da_amount",
                "other_expenses",
              ] as const
            ).map((k) => (
              <input
                key={k}
                className={inputClass}
                type={
                  k === "scheduled_date"
                    ? "date"
                    : k === "start_time" || k === "end_time"
                      ? "time"
                      : [
                            "candidate_count",
                            "honorarium",
                            "ta_amount",
                            "da_amount",
                            "other_expenses",
                          ].includes(k)
                        ? "number"
                        : "text"
                }
                step={k === "start_time" || k === "end_time" ? 900 : undefined}
                min={
                  k === "start_time" || k === "end_time" ? "00:00" : undefined
                }
                placeholder={assignmentPlaceholders[k]}
                value={assignment[k]}
                onChange={(e) =>
                  setAssignment({ ...assignment, [k]: e.target.value })
                }
              />
            ))}
          </div>
          <Button
            className={buttonClass}
            disabled={
              mutate.isPending ||
              updateAssignment.isPending ||
              !assignment.examiner_id ||
              !assignment.programme ||
              !assignment.department ||
              !assignment.scheduled_date
            }
            onClick={() =>
              editingAssignment ? updateAssignment.mutate() : mutate.mutate()
            }
           variant="outline">
            {editingAssignment ? "Update assignment" : "Create assignment"}
          </Button>
          {editingAssignment && (
            <Button
              className={buttonClass}
              type="button"
              onClick={() => setEditingAssignment(null)}
             variant="outline">
              Cancel edit
            </Button>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">Assessment</th>
                  <th className="p-2">Examiner</th>
                  <th className="p-2">Date</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Claim</th>
                  <th className="p-2">Claim total</th>
                  <th className="p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.assignments.map((a) => (
                  <tr className="border-b" key={a.id}>
                    <td className="p-2">
                      {a.title}
                      <div className="text-xs text-[var(--muted-foreground)] capitalize">
                        {a.assessment_type}
                      </div>
                    </td>
                    <td className="p-2">{a.examiner?.name || "—"}</td>
                    <td className="p-2">
                      {formatExamDate(a.scheduled_date)}
                      {a.status === "alternate_proposed" && (
                        <div className="text-xs text-[var(--muted-foreground)]">
                          Proposed: {formatExamDate(a.proposed_date)}{" "}
                          {a.proposed_start_time || ""}–
                          {a.proposed_end_time || ""}
                        </div>
                      )}
                    </td>
                    <td className="p-2 capitalize">{a.status}</td>
                    <td className="p-2 capitalize">
                      {a.claim_status.replaceAll("_", " ")}
                    </td>
                    <td className="p-2">
                      {new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                      }).format(
                        Number(a.honorarium || 0) +
                          Number(a.ta_amount || 0) +
                          Number(a.da_amount || 0) +
                          Number(a.other_expenses || 0),
                      )}
                    </td>
                    <td className="p-2">
                      <div className="flex flex-wrap gap-1">
                        {a.status !== "cancelled" && (
                          <Button
                            onClick={() => {
                              setEditingAssignment(a.id);
                              setAssignment({
                                examiner_id: String(a.examiner_id),
                                assessment_type: a.assessment_type,
                                title: a.title,
                                programme: a.programme ?? "",
                                department: a.department ?? "",
                                scheduled_date:
                                  a.scheduled_date?.slice(0, 10) ?? "",
                                start_time: a.start_time?.slice(0, 5) ?? "",
                                end_time: a.end_time?.slice(0, 5) ?? "",
                                venue: a.venue ?? "",
                                candidate_count: String(a.candidate_count ?? 0),
                                honorarium: String(a.honorarium ?? 0),
                                ta_amount: String(a.ta_amount ?? 0),
                                da_amount: String(a.da_amount ?? 0),
                                other_expenses: String(a.other_expenses ?? 0),
                              });
                            }}
                            className="examiner-icon-button"
                            title={
                              a.status === "completed"
                                ? "Edit claim"
                                : "Edit assignment"
                            }
                            aria-label={
                              a.status === "completed"
                                ? `Edit claim for ${a.title}`
                                : `Edit assignment ${a.title}`
                            }
                           variant="ghost">
                            <Pencil size={16} aria-hidden="true" />
                          </Button>
                        )}
                        {a.status === "draft" && (
                          <Button
                            className={buttonClass}
                            onClick={() =>
                              action.mutate({ id: a.id, action: "invite" })
                            }
                           variant="outline">
                            Invite
                          </Button>
                        )}
                        {(a.status === "accepted" ||
                          a.status === "alternate_proposed") && (
                          <Button
                            className={buttonClass}
                            onClick={() =>
                              action.mutate({ id: a.id, action: "approve" })
                            }
                           variant="outline">
                            {a.status === "alternate_proposed"
                              ? "Approve alternative"
                              : "Approve"}
                          </Button>
                        )}
                        {a.status === "approved" && (
                          <Button
                            className={buttonClass}
                            onClick={() =>
                              action.mutate({ id: a.id, action: "complete" })
                            }
                           variant="outline">
                            Complete
                          </Button>
                        )}
                        {a.status === "completed" &&
                          a.claim_status === "not_submitted" && (
                            <Button
                              className={buttonClass}
                              onClick={() =>
                                action.mutate({
                                  id: a.id,
                                  action: "submit-claim",
                                })
                              }
                             variant="outline">
                              Submit claim on behalf
                            </Button>
                          )}
                        {a.claim_status === "submitted" && (
                          <Button
                            className={buttonClass}
                            onClick={() =>
                              claimAction.mutate({
                                id: a.id,
                                claim_status: "verified",
                              })
                            }
                           variant="outline">
                            Verify claim
                          </Button>
                        )}
                        {a.claim_status === "verified" && (
                          <Button
                            className={buttonClass}
                            onClick={() =>
                              claimAction.mutate({
                                id: a.id,
                                claim_status: "approved",
                              })
                            }
                           variant="outline">
                            Approve claim
                          </Button>
                        )}
                        {a.claim_status === "approved" && (
                          <Button
                            className={buttonClass}
                            onClick={() =>
                              claimAction.mutate({
                                id: a.id,
                                claim_status: "paid",
                              })
                            }
                           variant="outline">
                            Mark paid
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {editingExaminer && editForm && (
        <div className="examiner-dialog-backdrop" role="presentation">
          <section
            className="examiner-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="examiner-edit-title"
          >
            <header className="examiner-dialog-header">
              <div>
                <h2 id="examiner-edit-title">Edit examiner profile</h2>
                <p>Update directory and professional contact details.</p>
              </div>
              <Button
                type="button"
                className={buttonClass}
                onClick={() => {
                  setEditingExaminer(null);
                  setEditForm(null);
                }}
               variant="outline">
                Close
              </Button>
            </header>
            <div className="examiner-form-grid">
              {(
                [
                  ["name", "Full name"],
                  ["email", "Email address"],
                  ["phone", "Mobile number"],
                  ["designation", "Designation"],
                  ["organisation", "Organisation"],
                  ["department", "Department"],
                  ["qualification", "Qualifications"],
                  ["expertise", "Subject expertise / specialisation"],
                  ["city", "City"],
                  ["state", "State"],
                  ["country", "Country"],
                ] as const
              ).map(([key, label]) => (
                <label className="examiner-field" key={key}>
                  <span>{label}</span>
                  <input
                    className="examiner-input"
                    type={key === "email" ? "email" : "text"}
                    value={editForm[key] ?? ""}
                    onChange={(event) =>
                      setEditForm({ ...editForm, [key]: event.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <footer className="examiner-dialog-actions">
              <Button
                type="button"
                className={buttonClass}
                onClick={() => {
                  setEditingExaminer(null);
                  setEditForm(null);
                }}
               variant="outline">
                Cancel
              </Button>
              <Button
                type="button"
                className={buttonClass}
                disabled={
                  updateExaminer.isPending ||
                  !editForm.name.trim() ||
                  !editForm.email.trim()
                }
                onClick={() => updateExaminer.mutate()}
               variant="outline">
                {updateExaminer.isPending ? "Saving…" : "Save changes"}
              </Button>
            </footer>
            <p className="examiner-help-text">
              Email changes are subject to uniqueness validation. The current
              API updates the examiner directory record; linked login-account
              email synchronisation must be handled by the API before changing
              the login email of an already activated examiner.
            </p>
          </section>
        </div>
      )}
      {viewingExaminer && (
        <div className="examiner-dialog-backdrop" role="presentation">
          <section
            className="examiner-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="examiner-view-title"
          >
            <header className="examiner-dialog-header">
              <div>
                <h2 id="examiner-view-title">Examiner profile</h2>
                <p>Directory details and verification status.</p>
              </div>
              <Button
                type="button"
                className={buttonClass}
                onClick={() => setViewingExaminer(null)}
               variant="outline">
                Close
              </Button>
            </header>
            <dl className="examiner-profile-grid">
              {(
                [
                  ["Name", viewingExaminer.name],
                  ["Email", viewingExaminer.email],
                  ["Mobile", viewingExaminer.phone],
                  ["Designation", viewingExaminer.designation],
                  ["Organisation", viewingExaminer.organisation],
                  ["Department", viewingExaminer.department],
                  ["Qualifications", viewingExaminer.qualification],
                  ["Expertise", viewingExaminer.expertise],
                  ["City", viewingExaminer.city],
                  ["State", viewingExaminer.state],
                  ["Country", viewingExaminer.country],
                  ["Status", viewingExaminer.is_active ? "Active" : "Inactive"],
                  [
                    "Profile verification",
                    viewingExaminer.external_person?.verified_at
                      ? "Verified"
                      : "Pending",
                  ],
                  [
                    "Assignments",
                    String(viewingExaminer.assignments_count ?? 0),
                  ],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || "—"}</dd>
                </div>
              ))}
            </dl>
            <footer className="examiner-dialog-actions">
              <Button
                type="button"
                className={buttonClass}
                onClick={() => {
                  const record = viewingExaminer;
                  setViewingExaminer(null);
                  openEdit(record);
                }}
               variant="outline">
                Edit profile
              </Button>
            </footer>
          </section>
        </div>
      )}
      {query.isLoading && <p>Loading examiner records…</p>}
      {query.isError && <p role="alert">Unable to load examiner records.</p>}
    </main>
  );
}
