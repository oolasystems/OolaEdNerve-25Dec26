import { OolaAlert, OolaBadge, OolaFormField, OolaInput } from "../../../components";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Award, RefreshCw, Save, ListChecks, Send, Download, Upload } from "lucide-react";
import apiClient from "../../../shared/lib/api-client";
import { Button,
    Spinner } from "../../../shared/ui";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
type Intake = {
    id: number;
    name: string;
    programme?: { name: string } | null;
    session?: { name: string } | null;
    criteria_configured: boolean;
    criteria?: {
        academic_weightage: number;
        entrance_weightage: number;
        academic_qualification_level: string | null;
        entrance_exam_name: string | null;
        policy_notes: string | null;
        scoring_method?: 'qualifying_only' | 'entrance_only' | 'weighted';
        scoring_config?: { rounding_precision?: number } | string | null;
        tie_breakers?: string[] | string | null;
        qualifying_subject_rules?: { subjects?: Array<string | { subject_name?: string }> } | string | null;
    } | null;
    lists: Array<{
        id: number;
        name: string;
        status: string;
        list_type: string;
        generated_by_name?: string | null;
        approved_by_name?: string | null;
        approved_at?: string | null;
        published_by_name?: string | null;
        published_at?: string | null;
    }>;
};
type MeritPayload = { intakes: Intake[] };
type MeritListDetail = {
    merit_list: { id: number; status: string; list_type: string };
    entries: Array<{
        id: number;
        rank: number;
        aggregate_score: number | null;
        selection_status: string;
        application_number: string;
        first_name: string;
        last_name: string;
    }>;
};
const fetchIntakes = async () =>
    (await apiClient.get<MeritPayload>("/admissions/merit/intakes")).data;
export default function AdmissionMeritPage() {
    const client = useQueryClient();
    const query = useQuery({
        queryKey: ["admissions", "merit", "intakes"],
        queryFn: fetchIntakes,
    });
    const intakes = query.data?.intakes ?? [];
    const [chosen, setChosen] = useState<number | null>(null);
    const [selectedListId, setSelectedListId] = useState<number | null>(null);
    const [meritCsv, setMeritCsv] = useState<File | null>(null);
    const [reconciliation, setReconciliation] = useState<{
        total_rows: number;
        matched_count: number;
        missing_count: number;
        error_count: number;
        missing: Array<{ line: number; application_number: string }>;
        errors: Array<{ line: number; application_number: string; message: string }>;
        can_import: boolean;
    } | null>(null);
    const intakeId = chosen ?? intakes[0]?.id ?? null;
    const intake = intakes.find((x) => x.id === intakeId);
    const listDetail = useQuery({
        queryKey: ["admissions", "merit", "list", selectedListId],
        enabled: selectedListId !== null,
        queryFn: async () =>
            (await apiClient.get<MeritListDetail>(`/admissions/merit/lists/${selectedListId}`)).data,
    });
    type CriteriaDraft = {
        academic: string;
        entrance: string;
        level: string;
        exam: string;
        notes: string;
        method: 'qualifying_only' | 'entrance_only' | 'weighted';
        precision: string;
        tieBreakers: string;
    };
    const [criteriaDrafts, setCriteriaDrafts] = useState<Record<number, CriteriaDraft>>({});
    const savedCriteria = intake?.criteria;
    const defaults: CriteriaDraft = {
        academic: String(savedCriteria?.academic_weightage ?? 100),
        entrance: String(savedCriteria?.entrance_weightage ?? 0),
        level: savedCriteria?.academic_qualification_level ?? "",
        exam: savedCriteria?.entrance_exam_name ?? "",
        notes: savedCriteria?.policy_notes ?? "",
        method: savedCriteria?.scoring_method ?? ((Number(savedCriteria?.entrance_weightage ?? 0) > 0) ? 'weighted' : 'qualifying_only'),
        precision: String((typeof savedCriteria?.scoring_config === 'string' ? JSON.parse(savedCriteria.scoring_config || '{}') : savedCriteria?.scoring_config)?.rounding_precision ?? 4),
        tieBreakers: (() => {
            const value = savedCriteria?.tie_breakers;
            const parsed = typeof value === 'string' ? JSON.parse(value || '[]') : value;
            return Array.isArray(parsed) ? parsed.join(', ') : '';
        })(),
    };
    const draft = intakeId === null ? defaults : (criteriaDrafts[intakeId] ?? defaults);
    const { academic, entrance, level, exam, notes, method, precision, tieBreakers } = draft;
    const updateDraft = (patch: Partial<CriteriaDraft>) => {
        if (intakeId === null) return;
        setCriteriaDrafts((current) => ({
            ...current,
            [intakeId]: { ...(current[intakeId] ?? defaults), ...patch },
        }));
    };

    const save = useMutation({
        mutationFn: () =>
            apiClient.put(`/admissions/merit/intakes/${intakeId}/criteria`, {
                academic_weightage: Number(academic),
                entrance_weightage: Number(entrance),
                scoring_method: method,
                rounding_precision: Number(precision),
                tie_breakers: tieBreakers.split(',').map(value => value.trim()).filter(Boolean),
                academic_qualification_level: level || null,
                entrance_exam_name: exam || null,
                policy_notes: notes || null,
            }),
        onSuccess: async () => {
            toast.success("Merit criteria saved.");
            await client.invalidateQueries({
                queryKey: ["admissions", "merit", "intakes"],
            });
        },
        onError: (e) =>
            toast.error(getApiErrorMessage(e, "Unable to save merit criteria.")),
    });
    const generate = useMutation({
        mutationFn: () =>
            apiClient.post(`/admissions/merit/intakes/${intakeId}/generate`),
        onSuccess: async (r) => {
            toast.success(r.data.message);
            await client.invalidateQueries({
                queryKey: ["admissions", "merit", "intakes"],
            });
        },
        onError: (e) =>
            toast.error(getApiErrorMessage(e, "Unable to generate merit list.")),
    });
    const approve = useMutation({
        mutationFn: (id: number) => apiClient.post(`/admissions/merit/lists/${id}/approve`),
        onSuccess: async () => {
            toast.success("Merit list approved.");
            await client.invalidateQueries({ queryKey: ["admissions", "merit", "intakes"] });
        },
        onError: (e) => toast.error(getApiErrorMessage(e, "Unable to approve merit list.")),
    });
    const publish = useMutation({
        mutationFn: (id: number) =>
            apiClient.post(`/admissions/merit/lists/${id}/publish`),
        onSuccess: async () => {
            toast.success("Merit list published.");
            await client.invalidateQueries({
                queryKey: ["admissions", "merit", "intakes"],
            });
        },
        onError: (e) =>
            toast.error(getApiErrorMessage(e, "Unable to publish merit list.")),
    });
    const finalize = useMutation({
        mutationFn: (id: number) =>
            apiClient.post(`/admissions/merit/lists/${id}/finalize`),
        onSuccess: async (r, id) => {
            toast.success(r.data.message);
            setSelectedListId(id);
            await client.invalidateQueries({
                queryKey: ["admissions", "merit", "intakes"],
            });
            await client.invalidateQueries({
                queryKey: ["admissions", "merit", "list", id],
            });
        },
        onError: (e) =>
            toast.error(getApiErrorMessage(e, "Unable to finalize selection list.")),
    });
    const reconcileCsv = useMutation({
        mutationFn: async () => {
            if (!meritCsv || intakeId === null) throw new Error("Choose an intake and CSV file.");
            const form = new FormData();
            form.append("file", meritCsv);
            return (await apiClient.post(`/admissions/merit/intakes/${intakeId}/reconcile-csv`, form)).data;
        },
        onSuccess: (result) => {
            setReconciliation(result);
            toast.success("Merit CSV reconciliation completed.");
        },
        onError: (e) => toast.error(getApiErrorMessage(e, "Unable to reconcile merit CSV.")),
    });
    const importCsv = useMutation({
        mutationFn: async () => {
            if (!meritCsv || intakeId === null) throw new Error("Choose an intake and CSV file.");
            const form = new FormData();
            form.append("file", meritCsv);
            return (await apiClient.post(`/admissions/merit/intakes/${intakeId}/import-csv`, form)).data;
        },
        onSuccess: async (result) => {
            toast.success(result.message);
            setMeritCsv(null);
            setReconciliation(null);
            await client.invalidateQueries({ queryKey: ["admissions", "merit", "intakes"] });
        },
        onError: (e) => toast.error(getApiErrorMessage(e, "Unable to import merit CSV.")),
    });
    const exportCsv = async (listId: number) => {
        try {
            const response = await apiClient.get(`/admissions/merit/lists/${listId}/export-csv`, { responseType: "blob" });
            const url = window.URL.createObjectURL(response.data);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `merit-list-${listId}.csv`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            window.URL.revokeObjectURL(url);
        } catch (e) {
            toast.error(getApiErrorMessage(e, "Unable to export merit CSV."));
        }
    };
    if (query.isLoading)
        return (
            <div className="dashboard-state">
                <Spinner size={22} />
                <p>Loading merit workspace...</p>
            </div>
        );
    if (query.isError)
        return (
            <OolaAlert role="alert" variant="error">
                Unable to load merit management.{" "}
                <Button variant="secondary" onClick={() => void query.refetch()}>
                    Retry
                </Button>
            </OolaAlert>
        );
    return (
        <div className="admissions-eligibility">
            <div className="admissions-overview-toolbar">
                <div>
                    <h2>Selection &amp; Merit Management</h2>
                    <p>
                        Configure approved scoring weightages, generate provisional rankings
                        and publish authorized merit lists.
                    </p>
                </div>
                <Button variant="secondary" onClick={() => void query.refetch()}>
                    <RefreshCw size={15} /> Refresh
                </Button>
            </div>
            {!intakes.length ? (
                <OolaAlert role="alert" variant="info">
                    Create an admission intake before configuring merit criteria.
                </OolaAlert>
            ) : (
                <>
                    <div className="admissions-eligibility-intake">
                        <label htmlFor="merit-intake">Admission intake</label>
                        <select
                            id="merit-intake"
                            value={intakeId ?? ""}
                            onChange={(e) => setChosen(Number(e.target.value))}
                        >
                            {intakes.map((i) => (
                                <option key={i.id} value={i.id}>
                                    {i.name} · {i.programme?.name ?? "Programme"} ·{" "}
                                    {i.session?.name ?? "Session"}
                                </option>
                            ))}
                        </select>
                    </div>
                    <section className="admissions-eligibility-panel">
                        <div className="admissions-eligibility-heading">
                            <div>
                                <h3>
                                    <Award size={18} /> Merit calculation criteria
                                </h3>
                                <p>
                                    Use only weightages approved by the institution. The two
                                    weightages must total 100%.
                                </p>
                            </div>
                            <OolaBadge variant={intake?.criteria_configured ? "success" : "warning"}>
                                {intake?.criteria_configured ? "Configured" : "Not configured"}
                            </OolaBadge>
                        </div>
                        {!intake?.criteria_configured && (
                            <OolaAlert role="alert" variant="info">
                                No merit policy is saved for this intake yet. The displayed 100/0 values are form starting values only; they do not make entrance examination results compulsory for applicants.
                            </OolaAlert>
                        )}
                        <div className="admissions-eligibility-form">
                            <OolaFormField label="Scoring method" htmlFor="merit-scoring-method">
                                <select id="merit-scoring-method" value={method} onChange={e => updateDraft({ method: e.target.value as CriteriaDraft['method'] })}>
                                    <option value="qualifying_only">Qualifying examination only</option>
                                    <option value="entrance_only">Entrance examination only</option>
                                    <option value="weighted">Weighted academic + entrance</option>
                                </select>
                            </OolaFormField>
                            <OolaFormField label="Score rounding (decimal places)" htmlFor="merit-rounding-precision">
                                <OolaInput id="merit-rounding-precision" type="number" min="0" max="4" step="1" value={precision} onChange={e => updateDraft({ precision: e.target.value })} />
                            </OolaFormField>
                            <OolaFormField label="Tie-break priority (comma-separated codes)" htmlFor="merit-tie-breakers">
                                <OolaInput id="merit-tie-breakers" value={tieBreakers} onChange={e => updateDraft({ tieBreakers: e.target.value })} placeholder="higher_academic_percentage, earlier_submission, application_number" />
                            </OolaFormField>
                        </div>
                        <div className="admissions-eligibility-form">
                            <OolaFormField
                                label="Academic marks weightage (%)"
                                htmlFor="academic-marks-weightage"
                            >
                                <OolaInput
                                    id="academic-marks-weightage"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={academic}
                                    onChange={e => updateDraft({ academic: e.target.value })}
                                />
                            </OolaFormField>

                            <OolaFormField
                                label="Entrance percentile weightage (%)"
                                htmlFor="entrance-percentile-weightage"
                            >
                                <OolaInput
                                    id="entrance-percentile-weightage"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={entrance}
                                    onChange={e => updateDraft({ entrance: e.target.value })}
                                />
                            </OolaFormField>

                            <OolaFormField
                                label="Academic qualification level (optional)"
                                htmlFor="academic-qualification-level"
                            >
                                <OolaInput
                                    id="academic-qualification-level"
                                    value={level}
                                    onChange={e => updateDraft({ level: e.target.value })}
                                    placeholder="e.g. higher_secondary"
                                />
                            </OolaFormField>

                            <OolaFormField
                                label="Entrance examination (optional)"
                                htmlFor="entrance-examination"
                            >
                                <OolaInput
                                    id="entrance-examination"
                                    value={exam}
                                    onChange={e => updateDraft({ exam: e.target.value })}
                                    placeholder="e.g. CUET-UG"
                                />
                            </OolaFormField>
</div>

                        <OolaFormField
                            label="Approved policy notes"
                            htmlFor="approved-policy-notes"
                        >
                            <textarea
                                id="approved-policy-notes"
                                className="admissions-eligibility-notes"
                                rows={2}
                                value={notes}
                                onChange={e => updateDraft({ notes: e.target.value })}
                                placeholder="Policy / ordinance reference"
                            />
                        </OolaFormField>
                        <div className="admissions-eligibility-actions">
                            <Button
                                onClick={() => save.mutate()}
                                disabled={
                                    save.isPending ||
                                    !Number.isInteger(Number(precision)) || Number(precision) < 0 || Number(precision) > 4 ||
                                    (method === 'qualifying_only' && (Number(academic) !== 100 || Number(entrance) !== 0)) ||
                                    (method === 'entrance_only' && (Number(academic) !== 0 || Number(entrance) !== 100)) ||
                                    (method === 'weighted' && Math.abs(Number(academic) + Number(entrance) - 100) > 0.001)
                                }
                            >
                                <Save size={15} /> Save criteria
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => generate.mutate()}
                                disabled={!intake?.criteria_configured || generate.isPending}
                            >
                                <ListChecks size={15} /> Generate provisional list
                            </Button>
                        </div>
                    </section>
                    <section className="admissions-eligibility-panel">
                        <div className="admissions-eligibility-heading">
                            <div>
                                <h3><Upload size={18} /> Merit CSV import and reconciliation</h3>
                                <p>Reconcile application numbers before importing. Imports create a draft list and still require independent approval.</p>
                            </div>
                        </div>
                        <OolaFormField label="Merit CSV file" htmlFor="merit-csv-file">
                            <input
                                id="merit-csv-file"
                                type="file"
                                accept=".csv,text/csv"
                                onChange={(event) => {
                                    setMeritCsv(event.target.files?.[0] ?? null);
                                    setReconciliation(null);
                                }}
                            />
                        </OolaFormField>
                        <div className="admissions-eligibility-actions">
                            <Button variant="secondary" onClick={() => reconcileCsv.mutate()} disabled={!meritCsv || reconcileCsv.isPending}>
                                <ListChecks size={15} /> Reconcile CSV
                            </Button>
                            <Button onClick={() => importCsv.mutate()} disabled={!reconciliation?.can_import || importCsv.isPending}>
                                <Upload size={15} /> Import as draft
                            </Button>
                        </div>
                        {reconciliation ? (
                            <OolaAlert role="alert" variant={reconciliation.can_import ? "success" : "warning"}>
                                {reconciliation.matched_count} matched of {reconciliation.total_rows}; {reconciliation.missing_count} missing; {reconciliation.error_count} invalid.
                                {[...reconciliation.missing.map((row) => `Line ${row.line}: application ${row.application_number} not found in this intake.`),
                                  ...reconciliation.errors.map((row) => `Line ${row.line}: ${row.message}`)].map((message, index) => (
                                    <span key={index}>{message}<br /></span>
                                ))}
                            </OolaAlert>
                        ) : null}
                    </section>
                    <section className="admissions-eligibility-panel">
                        <div className="admissions-eligibility-heading">
                            <div>
                                <h3>Merit lists</h3>
                                <p>Draft lists require review and authorized publication.</p>
                            </div>
                        </div>
                        {intake?.lists?.length ? (
                            intake.lists.map((list) => (
                                <div key={list.id} className="admissions-eligibility-applicant">
                                    <div className="admissions-eligibility-applicant-top">
                                        <div>
                                            <strong>{list.name}</strong>
                                            <small>
                                                List #{list.id} · {list.list_type}
                                            </small>
                                            <small>
                                                Generated by: {list.generated_by_name ?? "Unavailable"}
                                            </small>
                                            {list.approved_at ? (
                                                <small>
                                                    Approved by: {list.approved_by_name ?? "Unavailable"} ·{" "}
                                                    {new Date(list.approved_at).toLocaleString()}
                                                </small>
                                            ) : null}
                                            {list.published_at ? (
                                                <small>
                                                    Published by: {list.published_by_name ?? "Unavailable"} ·{" "}
                                                    {new Date(list.published_at).toLocaleString()}
                                                </small>
                                            ) : null}
                                        </div>
                                        <OolaBadge
                                            variant={list.status === "published" ? "success" : "warning"}
                                        >
                                            {list.status}
                                        </OolaBadge>
                                    </div>
                                    <Button size="sm" variant="secondary" onClick={() => void exportCsv(list.id)}>
                                        <Download size={14} /> Export CSV
                                    </Button>
                                    {list.status === "draft" ? (
                                        <Button size="sm" onClick={() => approve.mutate(list.id)} disabled={approve.isPending}>
                                            <ListChecks size={14} /> Approve
                                        </Button>
                                    ) : null}
                                    {list.status === "approved" ? (
                                        <Button size="sm" onClick={() => publish.mutate(list.id)} disabled={publish.isPending}>
                                            <Send size={14} /> Publish
                                        </Button>
                                    ) : null}
                                    {list.status === "published" ? (
                                        <>
                                            <Button size="sm" variant="secondary" onClick={() => setSelectedListId(list.id)}>
                                                <ListChecks size={14} /> View selection
                                            </Button>
                                            {list.list_type !== "final" ? (
                                                <Button size="sm" onClick={() => finalize.mutate(list.id)} disabled={finalize.isPending}>
                                                    <Send size={14} /> Finalize selection
                                                </Button>
                                            ) : null}
                                        </>
                                    ) : null}
                                </div>
                            ))
                        ) : (
                            <OolaAlert role="alert" variant="info">
                                No merit lists have been generated for this intake.
                            </OolaAlert>
                        )}
                    </section>
                    {selectedListId !== null ? (
                        <section className="admissions-eligibility-panel">
                            <div className="admissions-eligibility-heading">
                                <div>
                                    <h3>Selection list details</h3>
                                    <p>Ranked applicants and their current selection status.</p>
                                </div>
                                {listDetail.data?.merit_list ? (
                                    <OolaBadge variant={listDetail.data.merit_list.list_type === "final" ? "success" : "warning"}>
                                        {listDetail.data.merit_list.list_type}
                                    </OolaBadge>
                                ) : null}
                            </div>
                            {listDetail.isLoading ? <Spinner size={22} /> : null}
                            {listDetail.isError ? <OolaAlert role="alert" variant="error">Unable to load selection list entries.</OolaAlert> : null}
                            {listDetail.data?.entries.map((entry) => (
                                <div key={entry.id} className="admissions-eligibility-applicant">
                                    <div className="admissions-eligibility-applicant-top">
                                        <div>
                                            <strong>#{entry.rank} · {entry.first_name} {entry.last_name}</strong>
                                            <small>{entry.application_number} · Score: {entry.aggregate_score ?? "N/A"}</small>
                                        </div>
                                        <OolaBadge variant={entry.selection_status === "selected" ? "success" : entry.selection_status === "waitlisted" ? "warning" : "info"}>
                                            {entry.selection_status}
                                        </OolaBadge>
                                    </div>
                                </div>
                            ))}
                        </section>
                    ) : null}
                </>
            )}
        </div>
    );
}
