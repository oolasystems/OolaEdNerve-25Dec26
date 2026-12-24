import { OolaAlert, OolaBadge, OolaFormField, OolaInput } from "../../../components";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, ClipboardCheck, RefreshCw, Save } from "lucide-react";
import { eligibilityService, qualifyingRouteService, type ProgrammeQualifyingRoute, type InstitutionSubjectOption } from "../../../shared/services/admission-service";
import type { EligibilityCriteria, EligibilityApplicant } from "../../../shared/services/admission-service";
import { Button,
  Spinner } from "../../../shared/ui";
import { getApiErrorMessage } from "../../../shared/lib/api-error";

const blankCriteria: EligibilityCriteria = {
  minimum_qualification_level: "",
  minimum_percentage: null,
  required_subjects: [],
  entrance_exam_name: "",
  minimum_percentile: null,
  require_verified_documents: false,
};
const statusLabel: Record<string, string> = {
  eligible: "Eligible",
  not_eligible: "Not eligible",
  manual_verification: "Manual verification",
  pending_verification: "Not assessed",
};

export default function AdmissionEligibilityPage() {
  const [intakeId, setIntakeId] = useState<number | null>(null);
  const intakesQuery = useQuery({
    queryKey: ["admissions", "eligibility", "intakes"],
    queryFn: () => eligibilityService.getIntakes(),
  });
  const intakes = intakesQuery.data?.intakes ?? [];
  // Use the first intake as the initial selection without an effect/state update.
  const selectedIntakeId = intakeId ?? intakes[0]?.id ?? null;
  const detailQuery = useQuery({
    queryKey: ["admissions", "eligibility", selectedIntakeId],
    queryFn: () => eligibilityService.getIntake(selectedIntakeId!),
    enabled: selectedIntakeId !== null,
  });
  const assessMutation = useMutation({
    mutationFn: ({
      applicantId,
      remarks,
    }: {
      applicantId: number;
      remarks: string;
    }) => eligibilityService.assess(applicantId, remarks),
    onSuccess: async (result) => {
      toast.success(
        `Assessment recorded: ${statusLabel[result.assessment.status] ?? result.assessment.status}.`,
      );
      await detailQuery.refetch();
      await intakesQuery.refetch();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Unable to assess applicant.")),
  });
  const selected = detailQuery.data;

  if (intakesQuery.isLoading)
    return (
      <div className="dashboard-state">
        <Spinner size={22} />
        <p>Loading eligibility workspace...</p>
      </div>
    );
  if (intakesQuery.isError)
    return (
      <div className="admissions-dashboard-state">
        <OolaAlert role="alert" variant="error">Unable to load admission intakes.</OolaAlert>
        <Button variant="secondary" onClick={() => void intakesQuery.refetch()}>
          Retry
        </Button>
      </div>
    );

  return (
    <div className="admissions-eligibility">
      <div className="admissions-overview-toolbar">
        <div>
          <h2>Eligibility Verification</h2>
          <p>
            Configure approved admission requirements and assess applicants
            against the submitted evidence.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            void intakesQuery.refetch();
            void detailQuery.refetch();
          }}
          disabled={intakesQuery.isFetching || detailQuery.isFetching}
        >
          <RefreshCw size={15} /> Refresh
        </Button>
      </div>
      {!intakes.length ? (
        <OolaAlert role="alert" variant="info">
          No admission intakes are available. Create an intake before
          configuring eligibility.
        </OolaAlert>
      ) : (
        <>
          <div className="admissions-eligibility-intake">
            <label htmlFor="eligibility-intake">Admission intake</label>
            <select
              id="eligibility-intake"
              value={selectedIntakeId ?? ""}
              onChange={(event) => setIntakeId(Number(event.target.value))}
            >
              {intakes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.programme?.name ?? "Programme"} ·{" "}
                  {item.session?.name ?? "Session"}
                </option>
              ))}
            </select>
            <div className="admissions-eligibility-intake-meta">
              {selected?.intake.programme?.level ??
                selected?.intake.programme?.code ??
                "Programme"}{" "}
              · {selected?.applications.length ?? 0} applications
            </div>
          </div>
          {detailQuery.isLoading ? (
            <div className="dashboard-state">
              <Spinner size={22} />
              <p>Loading intake eligibility...</p>
            </div>
          ) : detailQuery.isError || !selected ? (
            <OolaAlert role="alert" variant="error">
              Unable to load this intake's eligibility details.
            </OolaAlert>
          ) : (
            <>
              <CriteriaConfiguration
                key={selected.intake.id}
                intakeId={selected.intake.id}
                initialCriteria={selected.criteria}
                initialNotes={selected.administrator_notes ?? ""}
                configured={Boolean(selected.criteria)}
              />
              {selected.intake.programme?.id ? (
                <QualifyingRoutesEditor
                  programmeId={selected.intake.programme.id}
                  programmeName={selected.intake.programme.name}
                />
              ) : null}
              <section className="admissions-eligibility-panel">
                <div className="admissions-eligibility-heading">
                  <div>
                    <h3>Applicants</h3>
                    <p>
                      Run an evidence check and record the administrator's
                      assessment.
                    </p>
                  </div>
                  <OolaBadge>{selected.applications.length} applications</OolaBadge>
                </div>
                {!selected.criteria ? (
                  <OolaAlert role="alert" variant="warning">
                    Save the approved criteria before assessing applicants.
                  </OolaAlert>
                ) : selected.applications.length === 0 ? (
                  <OolaAlert role="alert" variant="info">
                    No applications have been received for this intake.
                  </OolaAlert>
                ) : (
                  <div className="admissions-eligibility-applicants">
                    {selected.applications.map((applicant) => (
                      <ApplicantCard
                        key={applicant.id}
                        applicant={applicant}
                        busy={assessMutation.isPending}
                        onAssess={(remarks) =>
                          assessMutation.mutate({
                            applicantId: applicant.id,
                            remarks,
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

function CriteriaConfiguration({
  intakeId,
  initialCriteria,
  initialNotes,
  configured,
}: {
  intakeId: number;
  initialCriteria: EligibilityCriteria | null;
  initialNotes: string;
  configured: boolean;
}) {
  const client = useQueryClient();
  // This component mounts only after the intake detail query has data. Its key
  // is the intake ID, so switching intakes initializes the form from that intake
  // without synchronizing server data into state through an effect.
  const [criteria, setCriteria] = useState<EligibilityCriteria>({
    ...blankCriteria,
    ...(initialCriteria ?? {}),
  });
  const [notes, setNotes] = useState(initialNotes);
  const saveMutation = useMutation({
    mutationFn: () =>
      eligibilityService.saveCriteria(intakeId, {
        criteria,
        administrator_notes: notes,
      }),
    onSuccess: async () => {
      toast.success("Eligibility criteria saved.");
      await client.invalidateQueries({
        queryKey: ["admissions", "eligibility", intakeId],
      });
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "Unable to save eligibility criteria."),
      ),
  });
  const update = <K extends keyof EligibilityCriteria>(
    key: K,
    value: EligibilityCriteria[K],
  ) => setCriteria((current) => ({ ...current, [key]: value }));

  return (
    <section className="admissions-eligibility-panel">
      <div className="admissions-eligibility-heading">
        <div>
          <h3>Eligibility criteria</h3>
          <p>
            Enter only requirements formally approved for this programme and
            intake. Leave fields blank when they do not apply.
          </p>
        </div>
        <OolaBadge variant={configured ? "success" : "warning"}>
          {configured ? "Configured" : "Not configured"}
        </OolaBadge>
      </div>
      <div className="admissions-eligibility-form">
        <OolaFormField
          label="Minimum qualification level"
          htmlFor="elig-min-qualification"
        >
          <OolaInput
            id="elig-min-qualification"
            value={criteria.minimum_qualification_level ?? ""}
            onChange={(event) =>
              update("minimum_qualification_level", event.target.value)
            }
            placeholder="e.g. higher_secondary, bachelor, master"
          />
        </OolaFormField>
        <OolaFormField label="Minimum percentage" htmlFor="elig-min-percentage">
          <OolaInput
            id="elig-min-percentage"
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={criteria.minimum_percentage ?? ""}
            onChange={(event) =>
              update(
                "minimum_percentage",
                event.target.value === "" ? null : Number(event.target.value),
              )
            }
            placeholder="Not applicable"
          />
        </OolaFormField>
        <OolaFormField
          label="Required entrance examination"
          htmlFor="elig-entrance-exam"
        >
          <OolaInput
            id="elig-entrance-exam"
            value={criteria.entrance_exam_name ?? ""}
            onChange={(event) =>
              update("entrance_exam_name", event.target.value)
            }
            placeholder="e.g. JEE Main, CUET-PG"
          />
        </OolaFormField>
        <OolaFormField label="Minimum percentile" htmlFor="elig-min-percentile">
          <OolaInput
            id="elig-min-percentile"
            type="number"
            min="0"
            max="100"
            step="0.001"
            value={criteria.minimum_percentile ?? ""}
            onChange={(event) =>
              update(
                "minimum_percentile",
                event.target.value === "" ? null : Number(event.target.value),
              )
            }
            placeholder="Not applicable"
          />
        </OolaFormField>
        <label className="admissions-eligibility-checkbox">
          <input
            type="checkbox"
            checked={Boolean(criteria.require_verified_documents)}
            onChange={(event) =>
              update("require_verified_documents", event.target.checked)
            }
          />{" "}
          Require supporting documents to be verified
        </label>
      </div>
      <OolaFormField label="Administrator notes" htmlFor="elig-admin-notes">
        <textarea
          id="elig-admin-notes"
          className="admissions-eligibility-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
          placeholder="Reference policy, ordinance or approval details"
        />
      </OolaFormField>
      <div className="admissions-eligibility-actions">
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
        >
          <Save size={15} />{" "}
          {saveMutation.isPending ? "Saving..." : "Save criteria"}
        </Button>
      </div>
    </section>
  );
}

function QualifyingRoutesEditor({
  programmeId,
  programmeName,
}: {
  programmeId: number;
  programmeName: string;
}) {
  const client = useQueryClient();
  const routesQuery = useQuery({
    queryKey: ["admissions", "qualifying-routes", programmeId],
    queryFn: () => qualifyingRouteService.getRoutes(programmeId),
  });
  const subjectsQuery = useQuery({
    queryKey: ["academic", "subjects", "active"],
    queryFn: () => qualifyingRouteService.getSubjects(),
  });
  // Keep only user edits in local state. The query remains the source of truth
  // until the user edits the routes, avoiding a state-syncing effect.
  const [editedRoutes, setEditedRoutes] = useState<ProgrammeQualifyingRoute[] | null>(null);
  const routes = editedRoutes ?? routesQuery.data?.routes ?? [];
  const updateRoutes = (
    updater: (current: ProgrammeQualifyingRoute[]) => ProgrammeQualifyingRoute[],
  ) => setEditedRoutes((current) => updater(current ?? routesQuery.data?.routes ?? []));

  const saveMutation = useMutation({
    mutationFn: () => qualifyingRouteService.saveRoutes(programmeId, routes),
    onSuccess: async () => {
      setEditedRoutes(null);
      toast.success("Programme qualifying routes saved.");
      await client.invalidateQueries({ queryKey: ["admissions", "qualifying-routes", programmeId] });
      await client.invalidateQueries({ queryKey: ["admissions", "eligibility",] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Unable to save qualifying routes.")),
  });
  const subjects = subjectsQuery.data?.subjects ?? [];
  const addRoute = () => updateRoutes((current) => [...current, {
    route_code: `ROUTE_${current.length + 1}`,
    route_name: "",
    qualification_level: "higher_secondary",
    entry_type: "regular",
    stream_or_discipline: "",
    minimum_percentage: null,
    is_active: true,
    subjects: [],
  }]);
  const updateRoute = (index: number, patch: Partial<ProgrammeQualifyingRoute>) =>
    updateRoutes((current) => current.map((route, i) => i === index ? { ...route, ...patch } : route));
  const addSubject = (routeIndex: number) => updateRoutes((current) => current.map((route, i) =>
    i === routeIndex ? { ...route, subjects: [...route.subjects, {
      subject_id: 0, subject_code: "", subject_name: "", requirement_type: "required", minimum_percentage: null,
    }] } : route));
  const updateSubject = (routeIndex: number, subjectIndex: number, patch: Partial<ProgrammeQualifyingRoute["subjects"][number]>) =>
    updateRoutes((current) => current.map((route, i) => i === routeIndex ? {
      ...route,
      subjects: route.subjects.map((subject, j) => j === subjectIndex ? { ...subject, ...patch } : subject),
    } : route));
  const removeSubject = (routeIndex: number, subjectIndex: number) =>
    updateRoutes((current) => current.map((route, i) => i === routeIndex ? {
      ...route, subjects: route.subjects.filter((_, j) => j !== subjectIndex),
    } : route));

  return (
    <section className="admissions-eligibility-panel">
      <div className="admissions-eligibility-heading">
        <div>
          <h3>Programme qualifying examination routes</h3>
          <p>
            Configure alternative qualifying routes for {programmeName}. Select subjects from the institution Subject Master.
            Every required subject must be present in the applicant's marksheet; any configured route may satisfy eligibility.
          </p>
        </div>
        <OolaBadge variant={routes.length ? "success" : "warning"}>{routes.length ? `${routes.length} routes` : "Not configured"}</OolaBadge>
      </div>
      {routesQuery.isLoading || subjectsQuery.isLoading ? (
        <div className="dashboard-state"><Spinner size={18} /><p>Loading qualifying master...</p></div>
      ) : routesQuery.isError || subjectsQuery.isError ? (
        <OolaAlert role="alert" variant="error">Unable to load programme routes or the institution Subject Master.</OolaAlert>
      ) : (
        <>
          {!subjects.length ? (
            <OolaAlert role="alert" variant="warning">No active subjects found. Add Physics, Chemistry, Mathematics and other qualifying subjects to the institution Subject Master first.</OolaAlert>
          ) : null}
          {routes.map((route, routeIndex) => (
            <div className="admissions-eligibility-panel" key={route.id ?? route.route_code} style={{ marginTop: 12 }}>
              <div className="admissions-eligibility-form">
                <OolaFormField label="Route code" htmlFor={`qroute-code-${routeIndex}`}>
                  <OolaInput id={`qroute-code-${routeIndex}`} value={route.route_code} onChange={(e) => updateRoute(routeIndex, { route_code: e.target.value })} />
                </OolaFormField>
                <OolaFormField label="Route name" htmlFor={`qroute-name-${routeIndex}`}>
                  <OolaInput id={`qroute-name-${routeIndex}`} value={route.route_name} onChange={(e) => updateRoute(routeIndex, { route_name: e.target.value })} placeholder="e.g. Higher Secondary - Science (PCM)" />
                </OolaFormField>
                <OolaFormField label="Qualification level" htmlFor={`qroute-level-${routeIndex}`}>
                  <select id={`qroute-level-${routeIndex}`} value={route.qualification_level} onChange={(e) => updateRoute(routeIndex, { qualification_level: e.target.value })}>
                    <option value="higher_secondary">Higher Secondary / Class XII</option>
                    <option value="diploma">Diploma</option>
                    <option value="secondary">Secondary / Class X</option>
                    <option value="undergraduate">Undergraduate</option>
                    <option value="postgraduate">Postgraduate</option>
                    <option value="other">Other</option>
                  </select>
                </OolaFormField>
                <OolaFormField label="Admission route type" htmlFor={`qroute-entry-type-${routeIndex}`}>
                  <select id={`qroute-entry-type-${routeIndex}`} value={route.entry_type} onChange={(e) => updateRoute(routeIndex, { entry_type: e.target.value as "regular" | "lateral_entry" })}>
                    <option value="regular">Regular entry</option>
                    <option value="lateral_entry">Lateral entry</option>
                  </select>
                </OolaFormField>
                <OolaFormField label="Stream / discipline (optional)" htmlFor={`qroute-stream-${routeIndex}`}>
                  <OolaInput id={`qroute-stream-${routeIndex}`} value={route.stream_or_discipline ?? ""} onChange={(e) => updateRoute(routeIndex, { stream_or_discipline: e.target.value })} placeholder="e.g. Science, Engineering, Mechanical Engineering" />
                </OolaFormField>
                <OolaFormField label="Minimum aggregate percentage (optional)" htmlFor={`qroute-min-${routeIndex}`}>
                  <OolaInput id={`qroute-min-${routeIndex}`} type="number" min="0" max="100" step="0.01" value={route.minimum_percentage ?? ""} onChange={(e) => updateRoute(routeIndex, { minimum_percentage: e.target.value === "" ? null : Number(e.target.value) })} />
                </OolaFormField>
                <label className="admissions-eligibility-checkbox">
                  <input type="checkbox" checked={route.is_active} onChange={(e) => updateRoute(routeIndex, { is_active: e.target.checked })} /> Active route
                </label>
              </div>
              <div className="admissions-eligibility-heading" style={{ marginTop: 14 }}>
                <div><h4>Required / optional subjects</h4><p>Required subjects must be present. Optional subjects are captured for reference and merit/tie-break use.</p></div>
                <Button size="sm" variant="secondary" onClick={() => addSubject(routeIndex)}>Add subject</Button>
              </div>
              {route.subjects.map((subject, subjectIndex) => (
                <div className="admissions-eligibility-form" key={`${routeIndex}-${subjectIndex}`}>
                  <OolaFormField label="Subject Master" htmlFor={`qroute-${routeIndex}-subject-${subjectIndex}`}>
                    <select id={`qroute-${routeIndex}-subject-${subjectIndex}`} value={subject.subject_id || ""} onChange={(e) => {
                      const selected = subjects.find((item) => item.id === Number(e.target.value));
                      updateSubject(routeIndex, subjectIndex, {
                        subject_id: selected?.id ?? 0,
                        subject_code: selected?.code ?? "",
                        subject_name: selected?.name ?? "",
                      });
                    }}>
                      <option value="">Select subject</option>
                      {subjects.map((item: InstitutionSubjectOption) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
                    </select>
                  </OolaFormField>
                  <OolaFormField label="Requirement" htmlFor={`qroute-${routeIndex}-requirement-${subjectIndex}`}>
                    <select id={`qroute-${routeIndex}-requirement-${subjectIndex}`} value={subject.requirement_type} onChange={(e) => updateSubject(routeIndex, subjectIndex, { requirement_type: e.target.value as "required" | "optional" })}>
                      <option value="required">Required</option><option value="optional">Optional</option>
                    </select>
                  </OolaFormField>
                  <OolaFormField label="Minimum subject percentage (optional)" htmlFor={`qroute-${routeIndex}-subject-min-${subjectIndex}`}>
                    <OolaInput id={`qroute-${routeIndex}-subject-min-${subjectIndex}`} type="number" min="0" max="100" step="0.01" value={subject.minimum_percentage ?? ""} onChange={(e) => updateSubject(routeIndex, subjectIndex, { minimum_percentage: e.target.value === "" ? null : Number(e.target.value) })} />
                  </OolaFormField>
                  <Button size="sm" variant="ghost" onClick={() => removeSubject(routeIndex, subjectIndex)}>Remove</Button>
                </div>
              ))}
              <Button size="sm" variant="ghost" onClick={() => updateRoutes((current) => current.filter((_, i) => i !== routeIndex))}>Remove route</Button>
            </div>
          ))}
          <div className="admissions-eligibility-actions">
            <Button variant="secondary" onClick={addRoute}>Add qualifying route</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || routes.some((route) => !route.route_code.trim() || !route.route_name.trim() || route.subjects.some((subject) => !subject.subject_id))}>
              <Save size={15} /> {saveMutation.isPending ? "Saving..." : "Save qualifying routes"}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function ApplicantCard({
  applicant,
  busy,
  onAssess,
}: {
  applicant: EligibilityApplicant;
  busy: boolean;
  onAssess: (remarks: string) => void;
}) {
  const [remarks, setRemarks] = useState(applicant.assessment?.remarks ?? "");
  const tone =
    applicant.assessment?.status === "eligible"
      ? "success"
      : applicant.assessment?.status === "not_eligible"
        ? "danger"
        : "warning";
  return (
    <article className="admissions-eligibility-applicant">
      <div className="admissions-eligibility-applicant-top">
        <div>
          <strong>{applicant.applicant_name}</strong>
          <small>
            {applicant.application_number} ·{" "}
            {applicant.status.replaceAll("_", " ")}
          </small>
        </div>
        <OolaBadge variant={tone}>
          {statusLabel[applicant.assessment?.status ?? "pending_verification"]}
        </OolaBadge>
      </div>
      <div className="admissions-eligibility-evidence">
        <div>
          <b>Qualifications</b>
          <span>
            {applicant.qualifications.length
              ? applicant.qualifications
                  .map(
                    (q) =>
                      `${q.qualification_name} (${q.percentage ?? "marks pending"}%)`,
                  )
                  .join(" · ")
              : "Not submitted"}
          </span>
          {applicant.qualifications.some((qualification) => qualification.subjects?.length) ? (
            <small>
              {applicant.qualifications.flatMap((qualification) => qualification.subjects ?? [])
                .map((subject) => `${subject.subject_name}: ${subject.marks_obtained ?? "—"}/${subject.maximum_marks ?? "—"}`)
                .join(" · ")}
            </small>
          ) : null}
        </div>
        <div>
          <b>Entrance exams</b>
          <span>
            {applicant.entrance_exams.length
              ? applicant.entrance_exams
                  .map(
                    (exam) =>
                      `${exam.exam_name}${exam.percentile ? ` · ${exam.percentile} percentile` : ""}`,
                  )
                  .join(" · ")
              : "Not submitted"}
          </span>
        </div>
      </div>
      {applicant.assessment?.checks?.length ? (
        <ul className="admissions-eligibility-checks">
          {applicant.assessment.checks.map((check, index) => (
            <li key={`${check.criterion}-${index}`}>
              <span>{check.criterion}</span>
              <OolaBadge
                variant={
                  check.result === "met"
                    ? "success"
                    : check.result === "not_met"
                      ? "danger"
                      : "warning"
                }
              >
                {check.result.replaceAll("_", " ")}
              </OolaBadge>
              <small>{check.detail}</small>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="admissions-eligibility-assess">
        <input
          aria-label={`Assessment remarks for ${applicant.applicant_name}`}
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
          placeholder="Assessment remarks (optional)"
        />
        <Button size="sm" onClick={() => onAssess(remarks)} disabled={busy}>
          <ClipboardCheck size={14} /> Assess
        </Button>
      </div>
      {applicant.assessment?.assessed_at ? (
        <small className="admissions-eligibility-assessed">
          <CheckCircle2 size={13} /> Last assessed{" "}
          {new Date(applicant.assessment.assessed_at).toLocaleString()}
        </small>
      ) : null}
    </article>
  );
}
