import "../academic.css";
import { ArrowLeft, BookOpen, CalendarDays, Printer } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";

import { academicStructureService } from "../../../shared/services/academic-service";
import type { SyllabusStatus } from "../../../shared/types/academic";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { Alert, Badge, Button } from "../../../shared/ui";

const STATUS_LABEL: Record<SyllabusStatus, string> = {
  draft: "Draft", in_review: "In Review", approved: "Approved", published: "Published", archived: "Archived",
};
const STATUS_TONE: Record<SyllabusStatus, "success" | "warning" | "info" | "neutral"> = {
  draft: "neutral", in_review: "warning", approved: "info", published: "success", archived: "neutral",
};

const SyllabusViewerPage = () => {
  const { syllabusId } = useParams();
  const navigate = useNavigate();
  const id = Number(syllabusId);
  const query = useQuery({
    queryKey: ["academic", "syllabus", id],
    queryFn: () => academicStructureService.getSyllabus(id),
    enabled: Number.isFinite(id) && id > 0,
  });
  const syllabus = query.data?.syllabus;

  const printSyllabus = () => window.print();

  if (query.isLoading) return <div className="institution-page-loading">Loading syllabus...</div>;
  if (query.isError || !syllabus) {
    return (
      <div className="academic-syllabus-page">
        <Alert tone="error">{getApiErrorMessage(query.error, "Unable to load syllabus details.")}</Alert>
        <Button type="button" variant="secondary" onClick={() => navigate("/institution/academic/syllabi")}>Back to syllabi</Button>
      </div>
    );
  }

  return (
    <div className="academic-syllabus-page academic-syllabus-viewer">
      <div className="academic-syllabus-page__toolbar academic-syllabus-no-print">
        <Button type="button" variant="secondary" onClick={() => navigate("/institution/academic/syllabi")}><ArrowLeft size={16} /> Back to syllabi</Button>
        <div><h1>Syllabus Viewer</h1><p>Read-only view of the selected syllabus version.</p></div>
        <div className="academic-syllabus-viewer-actions">
          {syllabus.status === "draft" && (
            <Button type="button" onClick={() => navigate(`/institution/academic/syllabi/${syllabus.id}/edit`)}>Edit draft</Button>
          )}
          <Button type="button" variant="secondary" onClick={printSyllabus}><Printer size={16} /> Print / Save PDF</Button>
        </div>
      </div>

      <article className="academic-syllabus-document">
        <header className="academic-syllabus-document__header">
          <div className="academic-syllabus-document__brand"><BookOpen size={22} /><span>ACADEMIC SYLLABUS</span></div>
          <Badge tone={STATUS_TONE[syllabus.status]}>{STATUS_LABEL[syllabus.status]}</Badge>
          <h1>{syllabus.title}</h1>
          <p className="academic-syllabus-document__subject">{syllabus.subject?.code} · {syllabus.subject?.name}</p>
          <div className="academic-syllabus-document__meta">
            <span><strong>Version</strong>{syllabus.version}</span>
            <span><strong>Academic session</strong>{syllabus.academic_session?.code ?? "All sessions"}</span>
            <span><strong>Author</strong>{syllabus.author?.name ?? "—"}</span>
            <span><strong>Approved by</strong>{syllabus.approver?.name ?? "Not approved"}</span>
          </div>
          <div className="academic-syllabus-document__dates">
            {syllabus.approved_at && <span><CalendarDays size={14} /> Approved {new Date(syllabus.approved_at).toLocaleDateString()}</span>}
            {syllabus.published_at && <span><CalendarDays size={14} /> Published {new Date(syllabus.published_at).toLocaleDateString()}</span>}
          </div>
        </header>

        <section className="academic-syllabus-document__contents">
          <h2>Course contents</h2>
          {syllabus.units?.length ? syllabus.units.slice().sort((a, b) => a.position - b.position).map((unit, index) => (
            <section className="academic-syllabus-document__unit" key={unit.id ?? `${unit.unit_number}-${index}`}>
              <div className="academic-syllabus-document__unit-heading">
                <div><span>UNIT {unit.position || index + 1}</span><h3>{unit.unit_number}. {unit.title}</h3></div>
                <strong>{unit.prescribed_hours} hours</strong>
              </div>
              {unit.topics && <div className="academic-syllabus-document__text"><h4>Topics</h4><pre>{unit.topics}</pre></div>}
              {unit.learning_outcomes && <div className="academic-syllabus-document__text"><h4>Learning outcomes</h4><pre>{unit.learning_outcomes}</pre></div>}
            </section>
          )) : <p className="institution-muted">No units have been added to this syllabus.</p>}
        </section>

        <footer className="academic-syllabus-document__footer">
          <span>Version {syllabus.version}</span>
          <span>{syllabus.status === "published" ? "Official published syllabus" : "Controlled academic document"}</span>
        </footer>
      </article>
    </div>
  );
};

export default SyllabusViewerPage;
