import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import apiClient from "../../../shared/lib/api-client";
import { Button, Select, Textarea } from "../../../shared/ui";
type Template = {
  id: number;
  code: string;
  name: string;
  category: string;
  version: number;
  is_active: boolean;
  schema: {
    fields?: Array<{
      name: string;
      label: string;
      type: string;
      required?: boolean;
    }>;
  };
};
type Submission = {
  id: number;
  template_name: string;
  category: string;
  examiner_name: string;
  status: string;
  submitted_at: string | null;
  payload: Record<string, unknown>;
  review_note?: string | null;
};

const button =
  "inline-flex min-h-9 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] disabled:cursor-not-allowed disabled:opacity-50";
const CATEGORY_LABELS: Record<string, string> = {
  attendance_absentee: "Attendance & Absentee Report",
  marks_statement: "Final Marks Statement",
  remuneration_tada: "Remuneration & TA/DA Claim",
  duty_certificate: "Duty / Attendance Certificate",
  feedback_scrutiny: "Examination Feedback / Scrutiny Report",
  other: "Other",
};
const categoryLabel = (value: string) => CATEGORY_LABELS[value] || value;
export default function ExternalExaminerFormsPage() {
  const qc = useQueryClient();
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [templateDraft, setTemplateDraft] = useState({ code: "", name: "", category: "other", schemaJson: JSON.stringify({ fields: [{ name: "remarks", label: "Remarks", type: "textarea", required: false }] }, null, 2) });
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null);
  const templates = useQuery({
    queryKey: ["external-examiner-form-templates"],
    queryFn: async () =>
      (
        await apiClient.get<{ templates: Template[] }>(
          "/external-examiner-form-templates",
        )
      ).data.templates,
  });
  const submissions = useQuery({
    queryKey: ["external-examiner-form-submissions"],
    queryFn: async () =>
      (
        await apiClient.get<{ submissions: Submission[] }>(
          "/external-examiner-form-submissions",
        )
      ).data.submissions,
  });
  const saveTemplate = useMutation({
    mutationFn: async () => {
      const schema = JSON.parse(templateDraft.schemaJson) as Record<string, unknown>;
      return apiClient.post("/external-examiner-form-templates", {
        code: templateDraft.code,
        name: templateDraft.name,
        audience: "external_examiner",
        category: templateDraft.category,
        schema,
      });
    },
    onSuccess: async () => {
      toast.success("A new version of the form template has been saved.");
      setEditingTemplateId(null);
      await qc.invalidateQueries({ queryKey: ["external-examiner-form-templates"] });
    },
    onError: () => toast.error("Unable to save template. Check the code and JSON schema."),
  });
  const financeHandoff = useMutation({
    mutationFn: async (submissionId: number) =>
      apiClient.post(`/external-examiner-form-submissions/${submissionId}/finance-handoff`),
    onSuccess: async () => {
      toast.success("Verified claim handed to Finance.");
      await qc.invalidateQueries({ queryKey: ["external-examiner-form-submissions"] });
    },
    onError: () => toast.error("Unable to hand this claim to Finance. Confirm that the examination is completed and the claim is verified."),
  });
  const review = useMutation({
    mutationFn: async (v: { id: number; status: "verified" | "returned" | "rejected" }) =>
      apiClient.patch(`/external-examiner-form-submissions/${v.id}/review`, {
        status: v.status,
        review_note: reviewNotes[v.id] || undefined,
      }),
    onSuccess: async () => {
      toast.success("Submission review saved.");
      await qc.invalidateQueries({
        queryKey: ["external-examiner-form-submissions"],
      });
    },
    onError: () => toast.error("Unable to update submission review."),
  });
  return (
    <main className="examiner-page">
      <section className="examiner-panel">
        <div className="examiner-section-heading">
          <h2>Form template configuration</h2>
          <p>Create or revise institution-specific form templates. Saving a revision creates a new version; existing submissions retain their original version.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label>Template code<input className="examiner-review-note" placeholder="e.g. practical-attendance" value={templateDraft.code} onChange={(e) => setTemplateDraft({ ...templateDraft, code: e.target.value })} /></label>
          <label>Template name<input className="examiner-review-note" placeholder="e.g. Practical Attendance Report" value={templateDraft.name} onChange={(e) => setTemplateDraft({ ...templateDraft, name: e.target.value })} /></label>
          <label>Category<Select className="examiner-review-note" value={templateDraft.category} onChange={(e) => setTemplateDraft({ ...templateDraft, category: e.target.value })}>{Object.keys(CATEGORY_LABELS).map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}</Select></label>
          <label className="md:col-span-2">Form schema (JSON)<Textarea className="examiner-review-note" rows={8} spellCheck={false} value={templateDraft.schemaJson} onChange={(e) => setTemplateDraft({ ...templateDraft, schemaJson: e.target.value })} /></label>
        </div>
        <div className="examiner-actions">
          <Button className={button} disabled={saveTemplate.isPending || !templateDraft.code.trim() || !templateDraft.name.trim()} onClick={() => { try { JSON.parse(templateDraft.schemaJson); saveTemplate.mutate(); } catch { toast.error("Form schema must be valid JSON."); } }} variant="outline">{editingTemplateId ? "Save new template version" : "Create form template"}</Button>
          {editingTemplateId !== null && <Button className={button} onClick={() => { setEditingTemplateId(null); setTemplateDraft({ code: "", name: "", category: "other", schemaJson: JSON.stringify({ fields: [{ name: "remarks", label: "Remarks", type: "textarea", required: false }] }, null, 2) }); }} variant="outline">Cancel</Button>}
        </div>
      </section>
      <section className="examiner-panel">
        <div className="examiner-section-heading">
          <h2>Available online forms</h2>
          <p>
            These forms are completed in the examiner workspace. A print-ready
            copy is generated from the saved submission.
          </p>
        </div>
        {templates.isLoading ? (
          <p className="examiner-muted">Loading form catalogue…</p>
        ) : templates.isError ? (
          <p role="alert">Unable to load the form catalogue.</p>
        ) : (
          <div className="examiner-table-wrap">
            <table className="examiner-table">
              <thead>
                <tr>
                  <th>Form</th>
                  <th>Purpose</th>
                  <th>Fields</th>
                  <th>Version</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(templates.data ?? []).map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.name}</strong>
                      <small>{t.code}</small>
                    </td>
                    <td>{categoryLabel(t.category)}</td>
                    <td>{t.schema?.fields?.length ?? 0} online fields</td>
                    <td>v{t.version}</td>
                    <td>{t.is_active ? "Active" : "Archived"}<div className="examiner-actions"><Button className={button} type="button" onClick={() => { setEditingTemplateId(t.id); setTemplateDraft({ code: t.code, name: t.name, category: t.category, schemaJson: JSON.stringify(t.schema, null, 2) }); }} variant="outline">Create revision / Edit</Button></div></td>
                  </tr>
                ))}
                {!templates.data?.length && (
                  <tr>
                    <td colSpan={5}>No online forms are configured.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="examiner-panel">
        <div className="examiner-section-heading">
          <h2>Submitted forms</h2>
          <p>
            Review and verify examiner submissions before routing claims and
            records to the relevant department.
          </p>
        </div>
        {submissions.isLoading ? (
          <p className="examiner-muted">Loading submissions…</p>
        ) : submissions.isError ? (
          <p role="alert">Unable to load submissions.</p>
        ) : (
          <div className="examiner-table-wrap">
            <table className="examiner-table">
              <thead>
                <tr>
                  <th>Form</th>
                  <th>Examiner</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                {(submissions.data ?? []).map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.template_name}</strong>
                      <small>{categoryLabel(s.category)}</small>
                      <details className="examiner-submission-details">
                        <summary>View submitted data</summary>
                        <dl>
                          {Object.entries(s.payload ?? {}).map(([k, v]) => (
                            <div key={k}>
                              <dt>{k.replaceAll("_", " ")}</dt>
                              <dd>{String(v ?? "—")}</dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    </td>
                    <td>{s.examiner_name || "—"}</td>
                    <td>
                      {s.submitted_at
                        ? new Date(s.submitted_at).toLocaleString()
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`examiner-status examiner-status-${s.status}`}
                      >
                        {s.status.replaceAll("_", " ")}
                      </span>
                      {s.review_note && <small>{s.review_note}</small>}
                      {s.status === "submitted" && <Textarea className="examiner-review-note" aria-label={`Review note for ${s.template_name}`} placeholder="Review note (required to return)" rows={2} value={reviewNotes[s.id] || ""} onChange={(e) => setReviewNotes({ ...reviewNotes, [s.id]: e.target.value })} />}
                    </td>
                    <td>
                      {s.status === "submitted" ? (
                        <div className="examiner-actions">
                          <Button
                            className={button}
                            disabled={review.isPending}
                            onClick={() =>
                              review.mutate({ id: s.id, status: "verified" })
                            }
                           variant="outline">
                            Verify
                          </Button>
                          <Button
                            className={button}
                            disabled={review.isPending || !(reviewNotes[s.id] || "").trim()}
                            onClick={() => review.mutate({ id: s.id, status: "returned" })}
                           variant="outline">
                            Return for correction
                          </Button>
                        </div>
                      ) : s.status === "verified" && s.category === "remuneration_tada" ? (
                        <Button
                          className={button}
                          disabled={financeHandoff.isPending}
                          onClick={() => financeHandoff.mutate(s.id)}
                         variant="outline">
                          Hand off to Finance
                        </Button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
                {!submissions.data?.length && (
                  <tr>
                    <td colSpan={5}>No submissions received yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
