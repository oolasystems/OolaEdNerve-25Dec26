import { useCallback, useState, type ReactNode } from "react";
import { Download, FileUp, History, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";
import apiClient from "../lib/api-client";
import "./bulk-data.css";

type Props = {
  resource: string;
  title?: string;
  onImported?: () => void | Promise<unknown>;
  enablePdf?: boolean;
  pdfImportContent?: (file: File | null, programmeIds: number[], registerAnalyse: (handler: (() => void) | null) => void) => ReactNode;
  programmeOptions?: Array<{ id: number; code: string; name: string; duration_semesters: number; status?: string }>;
  resourceOptions?: Array<{ key: string; label: string; supportsPdf?: boolean }>;
};
type Preview = {
  import_id: number;
  filename: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  rows: Array<{
    row: number;
    data: Record<string, unknown>;
    valid: boolean;
    errors: string[];
  }>;
  errors: Array<{ row: number; messages: string[] }>;
};
type ImportHistory = {
  id: number;
  resource_key: string;
  original_filename: string;
  status: string;
  total_rows: number;
  imported_rows: number;
  invalid_rows: number;
  failed_rows: number;
  created_at: string;
  user?: { name: string };
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function BulkDataPanel({
  resource,
  title = "Bulk data",
  onImported,
  enablePdf = false,
  pdfImportContent,
  programmeOptions = [],
  resourceOptions = [],
}: Props) {
  const [dataResource, setDataResource] = useState(resource);
  const activeResource = resourceOptions.length ? dataResource : resource;
  const [expanded, setExpanded] = useState(false);
  const [format, setFormat] = useState<"xlsx" | "csv" | "pdf">("xlsx");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [history, setHistory] = useState<ImportHistory[]>([]);
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [programmeIds, setProgrammeIds] = useState<number[]>([]);
  const [previewDirty, setPreviewDirty] = useState(false);
  const [previewPage, setPreviewPage] = useState(0);
  const [pdfAnalyseHandler, setPdfAnalyseHandler] = useState<(() => void) | null>(null);
  const registerPdfAnalyse = useCallback((handler: (() => void) | null) => {
    setPdfAnalyseHandler(() => handler);
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const r = await apiClient.get("/bulk-data/imports", {
        params: { resource: activeResource, per_page: 10 },
      });
      setHistory(Array.isArray(r.data.data) ? r.data.data : []);
    } catch {
      toast.error("Unable to load import history.");
    }
  }, [activeResource]);

  const download = async (kind: "template" | "export") => {
    setBusy(true);
    try {
      const r = await apiClient.get(`/bulk-data/${activeResource}/${kind}`, {
        params: { format },
        responseType: "blob",
      });
      const disposition = String(r.headers["content-disposition"] ?? "");
      const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
      downloadBlob(
        r.data,
        match
          ? decodeURIComponent(match[1].replace(/"/g, ""))
          : `${activeResource}_${kind}.${format}`,
      );
    } catch {
      toast.error(
        `Unable to download ${kind}. Check your bulk-data permissions.`,
      );
    } finally {
      setBusy(false);
    }
  };
  const validate = async () => {
    if (!file) {
      toast.error("Choose a file first.");
      return;
    }
    if (format === "pdf") {
      setPreview(null);
      if (!pdfAnalyseHandler) {
        toast.error("PDF analysis is not ready yet. Please wait a moment and retry.");
        return;
      }
      pdfAnalyseHandler();
      return;
    }
    setBusy(true);
    setPreview(null);
    try {
      const body = new FormData();
      body.append("file", file);
      if (activeResource === "programme_course_structures") {
        programmeIds.forEach((id) => body.append("programme_ids[]", String(id)));
      }
      const r = await apiClient.post(`/bulk-data/${activeResource}/preview`, body);
      setPreview(r.data.data);
      setPreviewPage(0);
      setPreviewDirty(false);
      toast.success("File validated. Review the results before importing.");
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      toast.error(message ?? "Unable to validate the uploaded file.");
    } finally {
      setBusy(false);
    }
  };
  const confirm = async () => {
    if (!preview || preview.valid_rows === 0) return;
    if (
      !window.confirm(
        `Import ${preview.valid_rows} valid rows into ${title}? This action inserts new records and does not overwrite existing records.`,
      )
    )
      return;
    setBusy(true);
    try {
      if (previewDirty) {
        const saved = await apiClient.put(
          `/bulk-data/imports/${preview.import_id}/preview`,
          { rows: preview.rows.map(({ row, data }) => ({ row, data })) },
        );
        setPreview(saved.data.data);
        setPreviewDirty(false);
        if (saved.data.data.invalid_rows > 0) {
          toast.error("Some edited rows are invalid. Correct them before importing.");
          return;
        }
      }
      const r = await apiClient.post(
        `/bulk-data/imports/${preview.import_id}/confirm`,
      );
      toast.success(r.data.message ?? "Import completed.");
      setPreview(null);
      setPreviewDirty(false);
      setFile(null);
      await Promise.all([loadHistory(), Promise.resolve(onImported?.())]);
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      toast.error(message ?? "Import could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bulk-data-panel">
      <button
        type="button"
        className="bulk-data-toggle"
        onClick={() => {
          if (!expanded) void loadHistory();
          setExpanded((v) => !v);
        }}
        aria-expanded={expanded}
      >
        <span>
          <FileUp size={17} />
          <strong>{title}</strong>
          <small>Templates · Export · Import</small>
        </span>
        <span>{expanded ? "−" : "+"}</span>
      </button>
      {expanded && (
        <div className="bulk-data-content">
          <div className="bulk-data-actions">
            {resourceOptions.length > 0 && (
              <label>
                Data type
                <select
                  value={activeResource}
                  onChange={(event) => {
                    setDataResource(event.target.value);
                    setFile(null);
                    setPreview(null);
                    setPreviewDirty(false);
                    setProgrammeIds([]);
                    if (event.target.value !== "programme_course_structures" && format === "pdf") setFormat("xlsx");
                  }}
                >
                  {resourceOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
                </select>
              </label>
            )}
            <label>
              File format
              <select
                value={format}
                onChange={(e) => {
                  setFormat(e.target.value as "xlsx" | "csv" | "pdf");
                  setFile(null);
                  setPreview(null);
                  setPreviewDirty(false);
                }}
              >
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV (.csv)</option>
                {(resourceOptions.find((option) => option.key === activeResource)?.supportsPdf ?? enablePdf) && <option value="pdf">PDF (.pdf)</option>}
              </select>
            </label>
            <button type="button" disabled={busy} onClick={() => void download("template")}>
              <Download size={15} /> Download template
            </button>
            <button type="button" disabled={busy} onClick={() => void download("export")}>
              <Download size={15} /> Export existing
            </button>
          </div>
          {activeResource === "programme_course_structures" && (
            <div className="bulk-data-programme-target">
              <label>
                Target programme(s) — optional
                <select
                  multiple
                  value={programmeIds.map(String)}
                  onChange={(event) => { setProgrammeIds(Array.from(event.currentTarget.selectedOptions, (option: HTMLOptionElement) => Number(option.value))); setPreview(null); }}
                  size={Math.min(5, Math.max(2, programmeOptions.length))}
                >
                  {programmeOptions.filter((programme) => programme.status !== "inactive").map((programme) => (
                    <option key={programme.id} value={programme.id}>{programme.code} — {programme.name}</option>
                  ))}
                </select>
              </label>
              <small>Optional. For course-structure rows without a Programme Code, each selected programme receives a copy of the row.</small>
            </div>
          )}
          <div className="bulk-data-upload">
            <label>
              Import file
              <input
                type="file"
                accept={format === "pdf" ? "application/pdf,.pdf" : ".csv,.xlsx"}
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setPreview(null);
                  setPreviewDirty(false);
                }}
              />
            </label>
            <button type="button" disabled={busy || !file} onClick={() => void validate()}>
              <Upload size={15} /> Validate & preview
            </button>
          </div>
          {format === "pdf" && activeResource === "programme_course_structures" && (
            <div className="bulk-data-pdf-import">
              {pdfImportContent?.(file, programmeIds, registerPdfAnalyse) ?? <p className="bulk-data-note">PDF import is not configured for this data type.</p>}
            </div>
          )}
          {activeResource === "programme_course_structures" && format !== "pdf" && (
            <div className="bulk-data-note">
              <strong>Curriculum groups are independent.</strong> Keep the same Subject Master code across groups; set semester separately for each group.
            </div>
          )}
          {busy && <p className="bulk-data-note">Processing…</p>}
          {preview && (
            <div className="bulk-data-preview">
              <h4>Import preview — {preview.filename}</h4>
              <div className="bulk-data-counts">
                <span>Total: {preview.total_rows}</span>
                <span className="good">Valid: {preview.valid_rows}</span>
                <span className="bad">Invalid: {preview.invalid_rows}</span>
              </div>
              {preview.errors.length > 0 && (
                <div className="bulk-data-errors">
                  <strong>Rows requiring correction</strong>
                  {preview.errors.slice(0, 30).map((e) => (
                    <p key={e.row}>
                      Row {e.row}: {e.messages.join(" ")}
                    </p>
                  ))}
                </div>
              )}
              <div className="bulk-data-preview-table bulk-data-editable-table">
                <table>
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Validation</th>
                      {Object.keys(preview.rows[0]?.data ?? {}).map((key) => <th key={key}>{key.replace(/_/g, " ")}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.slice(previewPage * 50, (previewPage + 1) * 50).map((r, visibleIndex) => {
                      const rowIndex = previewPage * 50 + visibleIndex;
                      return (
                      <tr key={`${r.row}-${rowIndex}`} className={r.valid ? "is-valid" : "is-invalid"}>
                        <td>{r.row}</td>
                        <td title={r.errors.join(" ")}>
                          <span className={r.valid ? "bulk-data-row-valid" : "bulk-data-row-invalid"}>
                            {r.valid ? "Valid" : r.errors.join(" ")}
                          </span>
                        </td>
                        {Object.entries(r.data).map(([key, value]) => (
                          <td key={key}>
                            {["semester", "duration_semesters", "credits", "lecture_hours", "tutorial_hours", "practical_hours", "experiential_hours", "theory_marks", "practical_marks", "oral_marks", "duration_weeks", "position", "credit_override", "teaching_hours"].includes(key) ? (
                              <input
                                type="number"
                                min={key === "semester" || key === "duration_semesters" ? 1 : 0}
                                step={key === "credits" || key === "credit_override" ? "0.1" : "1"}
                                value={value == null ? "" : String(value)}
                                onChange={(event) => {
                                  const rows = [...preview.rows];
                                  rows[rowIndex] = { ...r, data: { ...r.data, [key]: event.target.value } };
                                  setPreview({ ...preview, rows });
                                  setPreviewDirty(true);
                                }}
                              />
                            ) : ["status", "entry_type", "requirement_type", "subject_type"].includes(key) ? (
                              <select
                                value={String(value ?? "")}
                                onChange={(event) => {
                                  const rows = [...preview.rows];
                                  rows[rowIndex] = { ...r, data: { ...r.data, [key]: event.target.value } };
                                  setPreview({ ...preview, rows });
                                  setPreviewDirty(true);
                                }}
                              >
                                {(key === "status" ? ["active", "inactive"] : key === "entry_type" ? ["regular", "lateral_entry"] : key === "requirement_type" ? ["core", "elective"] : ["theory", "practical"]).map((option) => <option key={option} value={option}>{option}</option>)}
                              </select>
                            ) : (
                              <input
                                value={String(value ?? "")}
                                onChange={(event) => {
                                  const rows = [...preview.rows];
                                  rows[rowIndex] = { ...r, data: { ...r.data, [key]: event.target.value } };
                                  setPreview({ ...preview, rows });
                                  setPreviewDirty(true);
                                }}
                              />
                            )}
                          </td>
                        ))}
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {preview.rows.length > 50 && (
                <div className="bulk-data-counts">
                  <span>Rows {previewPage * 50 + 1}–{Math.min((previewPage + 1) * 50, preview.rows.length)} of {preview.rows.length}</span>
                  <button type="button" disabled={previewPage === 0} onClick={() => setPreviewPage((page) => page - 1)}>Previous</button>
                  <button type="button" disabled={(previewPage + 1) * 50 >= preview.rows.length} onClick={() => setPreviewPage((page) => page + 1)}>Next</button>
                </div>
              )}
              {previewDirty && <p className="bulk-data-note">You have unsaved edits. They will be saved and revalidated before import.</p>}
              <button
                type="button"
                disabled={busy || preview.valid_rows === 0}
                onClick={() => void confirm()}
              >
                Confirm import ({preview.valid_rows} rows)
              </button>
            </div>
          )}
          <div className="bulk-data-history-head">
            <strong>Recent imports</strong>
            <button type="button" onClick={() => setShowHistory((v) => !v)}>
              <History size={14} />
              {showHistory ? "Hide" : "Show"} history
            </button>
            <button type="button" onClick={() => void loadHistory()}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
          {showHistory && (
            <div className="bulk-data-history">
              {history.length === 0 ? (
                <p>No imports found.</p>
              ) : (
                history.map((item) => (
                  <div key={item.id}>
                    <span>{item.original_filename}</span>
                    <span>{item.status}</span>
                    <small>
                      {item.imported_rows}/{item.total_rows} imported ·{" "}
                      {item.invalid_rows + item.failed_rows} errors ·{" "}
                      {new Date(item.created_at).toLocaleString()}
                    </small>
                  </div>
                ))
              )}
            </div>
          )}
          <p className="bulk-data-note">
            Imports are insert-only. Validate and review the preview before
            confirmation. Maximum 5,000 rows and 10 MB per file.
          </p>
        </div>
      )}
    </section>
  );
}
