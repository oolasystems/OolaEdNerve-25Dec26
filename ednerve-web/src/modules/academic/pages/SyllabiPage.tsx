import { OolaButton } from "../../../components";
import {
  BookOpen, CheckCircle2, FileText, ListPlus, Search, SendHorizonal, Trash2, UploadCloud, Eye,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { academicService, academicStructureService } from "../../../shared/services/academic-service";
import type { Syllabus, SyllabusStatus } from "../../../shared/types/academic";
import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { useDebouncedValue } from "../../../shared/lib/hooks/useDebouncedValue";
import { DataTable, FilterSelect } from "../../../shared/crud";
import type { DataTableColumn } from "../../../shared/crud";
import { Alert, Badge, Button, SearchInput } from "../../../shared/ui";

const EMPTY_LIST: never[] = [];
const STATUS_LABEL: Record<SyllabusStatus, string> = {
  draft: "Draft", in_review: "In Review", approved: "Approved", published: "Published", archived: "Archived",
};
const STATUS_TONE: Record<SyllabusStatus, "success" | "warning" | "info" | "neutral"> = {
  draft: "neutral", in_review: "warning", approved: "info", published: "success", archived: "neutral",
};

const SyllabiPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canManage = isInstitutionAdmin(user);
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const subjectsQuery = useQuery({ queryKey: ["academic", "subjects"], queryFn: () => academicService.getSubjects() });
  const subjects = subjectsQuery.data?.subjects ?? EMPTY_LIST;
  const syllabiQuery = useQuery({
    queryKey: ["academic", "syllabi", subjectFilter, statusFilter],
    queryFn: () => academicStructureService.getSyllabi({
      subject_id: subjectFilter !== "all" ? Number(subjectFilter) : undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
    }),
  });
  const allSyllabi = syllabiQuery.data?.syllabi ?? EMPTY_LIST;
  const filteredSyllabi = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return allSyllabi.filter((syllabus) => !term
      || syllabus.version.toLowerCase().includes(term)
      || syllabus.title.toLowerCase().includes(term)
      || (syllabus.subject?.code.toLowerCase().includes(term) ?? false)
      || (syllabus.subject?.name.toLowerCase().includes(term) ?? false));
  }, [allSyllabi, debouncedSearch]);

  const actionMutation = useMutation({
    mutationFn: async ({ action, id }: { action: string; id: number }) => {
      switch (action) {
        case "submit": return academicStructureService.submitSyllabus(id);
        case "approve": return academicStructureService.approveSyllabus(id);
        case "request-changes": return academicStructureService.requestSyllabusChanges(id);
        case "publish": return academicStructureService.publishSyllabus(id);
        case "archive": return academicStructureService.archiveSyllabus(id);
        case "clone": return academicStructureService.cloneSyllabus(id);
        default: throw new Error("Unknown action");
      }
    },
    onSuccess: async (_, { action }) => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "syllabi"] });
      const messages: Record<string, string> = {
        submit: "Syllabus submitted for review.", approve: "Syllabus approved.",
        "request-changes": "Syllabus returned to draft.", publish: "Syllabus published.",
        archive: "Syllabus archived.", clone: "Syllabus cloned as a new draft.",
      };
      toast.success(messages[action] ?? "Done.");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Syllabus action failed.")),
  });

  const columns: DataTableColumn<Syllabus>[] = [
    {
      key: "subject", header: "Subject",
      render: (syllabus) => (
        <div className="institution-name-cell">
          <div className="institution-avatar"><BookOpen size={17} /></div>
          <div><strong>{syllabus.subject?.name ?? "—"}</strong><span className="institution-mono">{syllabus.subject?.code}</span></div>
        </div>
      ),
    },
    { key: "version", header: "Version", render: (syllabus) => <span className="institution-mono">{syllabus.version}</span> },
    { key: "session", header: "Session", render: (syllabus) => <span className="institution-mono">{syllabus.academic_session?.code ?? "All sessions"}</span> },
    { key: "status", header: "Status", render: (syllabus) => <Badge tone={STATUS_TONE[syllabus.status]}>{STATUS_LABEL[syllabus.status]}</Badge> },
    { key: "title", header: "Title", render: (syllabus) => <span>{syllabus.title}</span> },
    {
      key: "actions", header: "",
      render: (syllabus) => (
        <span className="institution-row-actions">
          <OolaButton type="button" className="institution-icon-button" title="View syllabus" onClick={() => navigate(`/institution/academic/syllabi/${syllabus.id}`)}><Eye size={16} /></OolaButton>
          {canManage && syllabus.status === "draft" && (
            <>
              <OolaButton type="button" className="institution-icon-button" title="Edit draft" onClick={() => navigate(`/institution/academic/syllabi/${syllabus.id}/edit`)}><FileText size={16} /></OolaButton>
              <OolaButton type="button" className="institution-icon-button" title="Submit for review" onClick={() => actionMutation.mutate({ action: "submit", id: syllabus.id })}><SendHorizonal size={16} /></OolaButton>
            </>
          )}
          {canManage && syllabus.status === "in_review" && (
            <>
              <OolaButton type="button" className="institution-icon-button" title="Approve (separation of duties applies)" onClick={() => actionMutation.mutate({ action: "approve", id: syllabus.id })}><CheckCircle2 size={16} /></OolaButton>
              <OolaButton type="button" className="institution-icon-button" title="Request changes" onClick={() => actionMutation.mutate({ action: "request-changes", id: syllabus.id })}><FileText size={16} /></OolaButton>
            </>
          )}
          {canManage && syllabus.status === "approved" && <OolaButton type="button" className="institution-icon-button" title="Publish syllabus" onClick={() => actionMutation.mutate({ action: "publish", id: syllabus.id })}><UploadCloud size={16} /></OolaButton>}
          {canManage && (syllabus.status === "published" || syllabus.status === "archived") && <OolaButton type="button" className="institution-icon-button" title="Clone as new draft" onClick={() => actionMutation.mutate({ action: "clone", id: syllabus.id })}><ListPlus size={16} /></OolaButton>}
          {canManage && (syllabus.status === "draft" || syllabus.status === "in_review") && <OolaButton type="button" className="institution-icon-button danger" title="Archive" onClick={() => actionMutation.mutate({ action: "archive", id: syllabus.id })}><Trash2 size={16} /></OolaButton>}
        </span>
      ),
    },
  ];

  return (
    <div className="academic-syllabus-page">
      <div className="academic-syllabus-page__toolbar">
        <div><h1>Curriculum &amp; Syllabus</h1><p>Manage syllabus versions, content and academic approval.</p></div>
        {canManage && <Button type="button" onClick={() => navigate("/institution/academic/syllabi/new")}>New Syllabus</Button>}
      </div>
      <div className="institution-directory-toolbar">
        <SearchInput icon={Search} placeholder="Search by version, title or subject..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search syllabi" />
        <FilterSelect aria-label="Filter by subject" value={subjectFilter} onChange={setSubjectFilter}>
          <option value="all">All Subjects</option>
          {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} — {subject.name}</option>)}
        </FilterSelect>
        <FilterSelect aria-label="Filter by status" value={statusFilter} onChange={setStatusFilter}>
          <option value="all">All Statuses</option>
          {(Object.keys(STATUS_LABEL) as SyllabusStatus[]).map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
        </FilterSelect>
      </div>
      {syllabiQuery.isError && <Alert tone="error">Unable to load syllabi. <OolaButton type="button" onClick={() => void syllabiQuery.refetch()}>Retry</OolaButton></Alert>}
      <DataTable<Syllabus> columns={columns} rows={filteredSyllabi} rowKey={(syllabus) => syllabus.id}
        loading={syllabiQuery.isLoading} error={syllabiQuery.isError ? "Syllabi could not be loaded." : null}
        emptyMessage="No syllabi yet. Create the first syllabus for a subject." />
    </div>
  );
};

export default SyllabiPage;
