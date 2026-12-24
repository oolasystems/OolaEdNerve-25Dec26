import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import apiClient from "../../../shared/lib/api-client";
import { Button, Select, Textarea } from "../../../shared/ui";
type Field = {
  name: string;
  label: string;
  type: "text" | "date" | "number" | "textarea" | "select" | "checkbox";
  required?: boolean;
  options?: string[];
};
type Assignment = {
  id: number;
  title: string;
  assessment_type: string;
  scheduled_date?: string | null;
  venue?: string | null;
  status: string;
};
type Submission = {
  id: number;
  assignment_id: number;
  template_id: number;
  payload: Record<string, unknown>;
  status: string;
  review_note?: string | null;
  template_name: string;
};
type Template = {
  id: number;
  name: string;
  category: string;
  version: number;
  schema: { fields?: Field[] };
};
const input =
  "w-full min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)]";
const button =
  "inline-flex min-h-9 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-sm hover:bg-[var(--surface-secondary)] disabled:opacity-50";
const CATEGORY_LABELS: Record<string, string> = {
  attendance_absentee: "Attendance & Absentee Report",
  marks_statement: "Final Marks Statement",
  remuneration_tada: "Remuneration & TA/DA Claim",
  duty_certificate: "Duty / Attendance Certificate",
  feedback_scrutiny: "Examination Feedback / Scrutiny Report",
};
const categoryLabel = (v: string) => CATEGORY_LABELS[v] || v;
const esc = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
function printSubmission(
  title: string,
  assignment: Assignment,
  values: Record<string, unknown>,
  fields: Field[],
) {
  const rows = fields
    .map(
      (f) =>
        `<tr><th>${esc(f.label)}</th><td>${esc(values[f.name] === true ? "Yes" : values[f.name] === false ? "No" : values[f.name])}</td></tr>`,
    )
    .join("");
  const w = window.open("", "_blank", "width=900,height=700");
  if (!w) {
    toast.error("Allow pop-ups to print the form.");
    return;
  }
  w.document.write(
    `<!doctype html><html><head><title>${esc(title)}</title><style>body{font:14px Arial,sans-serif;color:#17212b;padding:32px}h1{font-size:22px}p{color:#555}.meta{margin:18px 0}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #9aa5ad;padding:9px;text-align:left;vertical-align:top}th{width:34%;background:#f1f4f5}.sign{display:flex;gap:60px;margin-top:70px}.sign div{width:45%;border-top:1px solid #333;padding-top:8px}@media print{button{display:none}}</style></head><body><h1>${esc(title)}</h1><p>OolaEdNerve · Examination record</p><div class="meta"><strong>Assignment:</strong> ${esc(assignment.title)}<br><strong>Assessment:</strong> ${esc(assignment.assessment_type)}<br><strong>Date:</strong> ${esc(assignment.scheduled_date || "—")}<br><strong>Venue:</strong> ${esc(assignment.venue || "—")}</div><table>${rows}</table><div class="sign"><div>External Examiner signature and date</div><div>Internal Examiner / Authorised Officer signature and date</div></div><script>window.onload=()=>window.print()<${"/"}script></body></html>`,
  );
  w.document.close();
}
export default function ExternalExaminerWorkspacePage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [values, setValues] = useState<Record<number, Record<string, unknown>>>(
    {},
  );
  const [signedFiles, setSignedFiles] = useState<Record<number, File | null>>(
    {},
  );
  const [responseNotes, setResponseNotes] = useState<Record<number, string>>(
    {},
  );
  const [alternatives, setAlternatives] = useState<
    Record<number, { date: string; start: string; end: string }>
  >({});
  const query = useQuery({
    queryKey: ["external-examiner-workspace"],
    queryFn: async () =>
      (
        await apiClient.get<{
          assignments: Assignment[];
          templates: Template[];
          submissions: Submission[];
        }>("/external-examiner-workspace")
      ).data,
  });
  const respond = useMutation({
    mutationFn: async (v: {
      id: number;
      response: "accepted" | "declined" | "alternate_proposed";
    }) => {
      const alt = alternatives[v.id];
      return apiClient.post(
        `/external-examiner-workspace/assignments/${v.id}/respond`,
        {
          response: v.response,
          note: responseNotes[v.id] || undefined,
          ...(v.response === "alternate_proposed"
            ? {
                proposed_date: alt?.date,
                proposed_start_time: alt?.start,
                proposed_end_time: alt?.end,
              }
            : {}),
        },
      );
    },
    onSuccess: async () => {
      toast.success("Invitation response recorded.");
      await qc.invalidateQueries({ queryKey: ["external-examiner-workspace"] });
    },
    onError: () => toast.error("Unable to record your response."),
  });
  const submit = useMutation({
    mutationFn: async (v: {
      assignment: Assignment;
      template: Template;
      payload: Record<string, unknown>;
      submit: boolean;
    }) => {
      const result = await apiClient.post(
        `/external-examiner-workspace/assignments/${v.assignment.id}/forms`,
        { template_id: v.template.id, payload: v.payload, submit: v.submit },
      );
      return { ...v, result };
    },
    onSuccess: (v) => {
      toast.success(v.submit ? "Online form submitted." : "Draft saved.");
      if (!v.submit) return;
      printSubmission(
        v.template.name,
        v.assignment,
        v.payload,
        v.template.schema.fields ?? [],
      );
    },
    onError: (error: unknown) => {
      const responseMessage =
        typeof error === "object" && error !== null && "response" in error
          ? (
              error as {
                response?: { data?: { message?: unknown } };
              }
            ).response?.data?.message
          : undefined;
      toast.error(
        typeof responseMessage === "string" && responseMessage.length > 0
          ? responseMessage
          : "Form submission failed. Please check required fields.",
      );
    },
  });
  const examinerSignoff = useMutation({
    mutationFn: (v: {
      assignmentId: number;
      submissionId: number;
      signoffType: string;
    }) =>
      apiClient.post(
        `/external-examiner-assignments/${v.assignmentId}/signoff`,
        {
          submission_id: v.submissionId,
          signoff_type: v.signoffType,
        },
      ),
    onSuccess: () => toast.success("Your examiner sign-off has been recorded."),
    onError: () => toast.error("Unable to record examiner sign-off."),
  });
  const uploadSigned = useMutation({
    mutationFn: async (v: { id: number; file: File }) => {
      const fd = new FormData();
      fd.append("document_type", "supporting_document");
      fd.append("file", v.file);
      return apiClient.post(
        `/external-examiner-workspace/assignments/${v.id}/documents`,
        fd,
      );
    },
    onSuccess: () =>
      toast.success("Signed copy uploaded as supporting evidence."),
    onError: () => toast.error("Unable to upload the signed copy."),
  });
  const templates = query.data?.templates ?? [];
  const submissions = query.data?.submissions ?? [];
  const draftForAssignment = (id: number) =>
    submissions.find(
      (submission) =>
        submission.assignment_id === id &&
        ["draft", "returned"].includes(submission.status),
    );
  const selectedTemplate = (id: number) => {
    const selectedId =
      selected[id] ?? String(draftForAssignment(id)?.template_id ?? "");
    return templates.find((template) => String(template.id) === selectedId);
  };
  return (
    <main className="examiner-page">
      {query.isLoading && (
        <div className="examiner-panel">Loading your assignments…</div>
      )}
      {query.isError && (
        <div className="examiner-panel" role="alert">
          Unable to load your examiner workspace.
        </div>
      )}
      {(query.data?.assignments ?? []).map((a) => {
        const template = selectedTemplate(a.id);
        const formValues =
          values[a.id] ?? draftForAssignment(a.id)?.payload ?? {};
        return (
          <section key={a.id} className="examiner-panel examiner-assignment">
            <div className="examiner-assignment-heading">
              <div>
                <h2>{a.title}</h2>
                <p>
                  {a.assessment_type} ·{" "}
                  {a.scheduled_date || "Date to be confirmed"} ·{" "}
                  {a.venue || "Venue to be confirmed"}
                </p>
              </div>
              <span className={`examiner-status examiner-status-${a.status}`}>
                {a.status}
              </span>
            </div>
            {a.status === "invited" && (
              <div className="examiner-form-card">
                <div className="examiner-field">
                  <label htmlFor={`response-note-${a.id}`}>Response note</label>
                  <Textarea
                    id={`response-note-${a.id}`}
                    className={input}
                    rows={2}
                    value={responseNotes[a.id] || ""}
                    onChange={(e) =>
                      setResponseNotes({
                        ...responseNotes,
                        [a.id]: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="examiner-form-grid">
                  <div className="examiner-field">
                    <label htmlFor={`alt-date-${a.id}`}>Alternative date</label>
                    <input
                      id={`alt-date-${a.id}`}
                      className={input}
                      type="date"
                      value={alternatives[a.id]?.date || ""}
                      onChange={(e) =>
                        setAlternatives({
                          ...alternatives,
                          [a.id]: {
                            date: e.target.value,
                            start: alternatives[a.id]?.start || "",
                            end: alternatives[a.id]?.end || "",
                          },
                        })
                      }
                    />
                  </div>
                  <div className="examiner-field">
                    <label htmlFor={`alt-start-${a.id}`}>
                      Alternative start
                    </label>
                    <input
                      id={`alt-start-${a.id}`}
                      className={input}
                      type="time"
                      value={alternatives[a.id]?.start || ""}
                      onChange={(e) =>
                        setAlternatives({
                          ...alternatives,
                          [a.id]: {
                            date: alternatives[a.id]?.date || "",
                            start: e.target.value,
                            end: alternatives[a.id]?.end || "",
                          },
                        })
                      }
                    />
                  </div>
                  <div className="examiner-field">
                    <label htmlFor={`alt-end-${a.id}`}>Alternative end</label>
                    <input
                      id={`alt-end-${a.id}`}
                      className={input}
                      type="time"
                      value={alternatives[a.id]?.end || ""}
                      onChange={(e) =>
                        setAlternatives({
                          ...alternatives,
                          [a.id]: {
                            date: alternatives[a.id]?.date || "",
                            start: alternatives[a.id]?.start || "",
                            end: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>
                <div className="examiner-actions">
                  <Button
                    className={button}
                    onClick={() =>
                      respond.mutate({ id: a.id, response: "accepted" })
                    }
                   variant="outline">
                    Accept assignment
                  </Button>
                  <Button
                    className={button}
                    onClick={() =>
                      respond.mutate({ id: a.id, response: "declined" })
                    }
                   variant="outline">
                    Decline
                  </Button>
                  <Button
                    className={button}
                    disabled={
                      !responseNotes[a.id]?.trim() ||
                      !alternatives[a.id]?.date ||
                      !alternatives[a.id]?.start ||
                      !alternatives[a.id]?.end ||
                      respond.isPending
                    }
                    onClick={() =>
                      respond.mutate({
                        id: a.id,
                        response: "alternate_proposed",
                      })
                    }
                   variant="outline">
                    Propose alternative slot
                  </Button>
                </div>
              </div>
            )}
            {(query.data?.submissions ?? [])
              .filter((submission) => submission.assignment_id === a.id)
              .map((submission) => (
                <div className="examiner-submission-status" key={submission.id}>
                  <strong>{submission.template_name}</strong>:{" "}
                  {submission.status.replaceAll("_", " ")}
                  {submission.review_note && <p>{submission.review_note}</p>}
                  {submission.status === "submitted" && (
                    <Button
                      className={button}
                      disabled={examinerSignoff.isPending}
                      onClick={() =>
                        examinerSignoff.mutate({
                          assignmentId: a.id,
                          submissionId: submission.id,
                          signoffType: submission.template_id
                            ? (templates.find(
                                (t) => t.id === submission.template_id,
                              )?.category ?? "final_record")
                            : "final_record",
                        })
                      }
                     variant="outline">
                      Confirm examiner sign-off
                    </Button>
                  )}
                </div>
              ))}
            {["approved", "completed"].includes(a.status) && (
              <div className="examiner-form-card">
                <div className="examiner-section-heading">
                  <h3>Complete an online examination form</h3>
                  <p>
                    Enter the information once. After submission, a print-ready
                    document opens for signing and download as PDF.
                  </p>
                </div>
                <div className="examiner-field">
                  <label htmlFor={`form-${a.id}`}>Form type</label>
                  <Select
                    id={`form-${a.id}`}
                    className={input}
                    value={selected[a.id] || ""}
                    onChange={(e) => {
                      setSelected({ ...selected, [a.id]: e.target.value });
                      setValues({ ...values, [a.id]: {} });
                    }}
                  >
                    <option value="">Select form…</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {categoryLabel(t.category)} · v{t.version}
                      </option>
                    ))}
                  </Select>
                </div>
                {template && (
                  <>
                    <div className="examiner-form-grid">
                      {(template.schema?.fields ?? []).map((f) => (
                        <div
                          className={`examiner-field ${f.type === "textarea" ? "examiner-field-wide" : ""}`}
                          key={f.name}
                        >
                          <label htmlFor={`${a.id}-${f.name}`}>
                            {f.label}
                            {f.required && <span aria-hidden="true"> *</span>}
                          </label>
                          {f.type === "textarea" ? (
                            <Textarea
                              id={`${a.id}-${f.name}`}
                              className={input}
                              rows={3}
                              required={!!f.required}
                              value={String(formValues[f.name] ?? "")}
                              onChange={(e) =>
                                setValues({
                                  ...values,
                                  [a.id]: {
                                    ...formValues,
                                    [f.name]: e.target.value,
                                  },
                                })
                              }
                            />
                          ) : f.type === "select" ? (
                            <Select
                              id={`${a.id}-${f.name}`}
                              className={input}
                              required={!!f.required}
                              value={String(formValues[f.name] ?? "")}
                              onChange={(e) =>
                                setValues({
                                  ...values,
                                  [a.id]: {
                                    ...formValues,
                                    [f.name]: e.target.value,
                                  },
                                })
                              }
                            >
                              <option value="">Select…</option>
                              {(f.options ?? []).map((o) => (
                                <option key={o}>{o}</option>
                              ))}
                            </Select>
                          ) : f.type === "checkbox" ? (
                            <label className="examiner-checkbox">
                              <input
                                id={`${a.id}-${f.name}`}
                                type="checkbox"
                                checked={formValues[f.name] === true}
                                onChange={(e) =>
                                  setValues({
                                    ...values,
                                    [a.id]: {
                                      ...formValues,
                                      [f.name]: e.target.checked,
                                    },
                                  })
                                }
                              />
                              <span>I confirm this declaration</span>
                            </label>
                          ) : (
                            <input
                              id={`${a.id}-${f.name}`}
                              className={input}
                              type={f.type}
                              min={f.type === "number" ? "0" : undefined}
                              required={!!f.required}
                              value={String(formValues[f.name] ?? "")}
                              onChange={(e) =>
                                setValues({
                                  ...values,
                                  [a.id]: {
                                    ...formValues,
                                    [f.name]: e.target.value,
                                  },
                                })
                              }
                            />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="examiner-actions">
                      <Button
                        className={button}
                        disabled={submit.isPending}
                        onClick={() =>
                          submit.mutate({
                            assignment: a,
                            template,
                            payload: formValues,
                            submit: false,
                          })
                        }
                       variant="outline">
                        Save draft
                      </Button>
                      <Button
                        className={button}
                        disabled={submit.isPending}
                        onClick={() => {
                          const fields = template.schema?.fields ?? [];
                          const missing = fields.find(
                            (f) =>
                              f.required &&
                              (formValues[f.name] === undefined ||
                                formValues[f.name] === "" ||
                                formValues[f.name] === false),
                          );
                          if (missing) {
                            toast.error(`${missing.label} is required.`);
                            return;
                          }
                          submit.mutate({
                            assignment: a,
                            template,
                            payload: formValues,
                            submit: true,
                          });
                        }}
                       variant="outline">
                        {submit.isPending
                          ? "Submitting…"
                          : "Submit form & generate printable copy"}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
            {["approved", "completed"].includes(a.status) && (
              <div className="examiner-field">
                <label htmlFor={`signed-${a.id}`}>
                  Signed PDF / supporting evidence (optional)
                </label>
                <div className="examiner-actions">
                  <input
                    id={`signed-${a.id}`}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) =>
                      setSignedFiles({
                        ...signedFiles,
                        [a.id]: e.target.files?.[0] ?? null,
                      })
                    }
                  />
                  <Button
                    className={button}
                    disabled={!signedFiles[a.id] || uploadSigned.isPending}
                    onClick={() => {
                      const file = signedFiles[a.id];
                      if (file) uploadSigned.mutate({ id: a.id, file });
                    }}
                   variant="outline">
                    Upload signed copy
                  </Button>
                </div>
                <small className="examiner-muted">
                  The online submission is the primary record. Upload a signed
                  copy only when your institution requires it.
                </small>
              </div>
            )}
          </section>
        );
      })}
      {!query.isLoading && !query.data?.assignments.length && (
        <div className="examiner-panel">
          No examination assignments are currently linked to this account.
        </div>
      )}
    </main>
  );
}
