import { OolaButton } from "../../../components";
import {
  ArrowLeft, ArrowDown, ArrowUp, Bold, Code2, Eye, Heading2,
  Italic, List, ListOrdered, Plus, Save, Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { academicService, academicStructureService } from "../../../shared/services/academic-service";
import type {
  AcademicSession, Syllabus, SyllabusUnit, CreateSyllabusPayload, UpdateSyllabusPayload,
} from "../../../shared/types/academic";
import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { Alert, Button, FormField, Input, Textarea } from "../../../shared/ui";

const EMPTY_LIST: never[] = [];
const makeUnit = (position: number): SyllabusUnit => ({
  position, unit_number: String(position), title: "", topics: "", learning_outcomes: "", prescribed_hours: 0,
});

type EditorForm = {
  subject_id: number;
  academic_session_id: number | null;
  version: string;
  title: string;
  units: SyllabusUnit[];
};

const blankForm: EditorForm = {
  subject_id: 0, academic_session_id: null, version: "", title: "", units: [makeUnit(1)],
};

const SyllabusEditorPage = () => {
  const { syllabusId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = isInstitutionAdmin(user);
  const isEdit = Boolean(syllabusId);
  const id = Number(syllabusId);

  const [form, setForm] = useState<EditorForm>(blankForm);
  const [activeUnit, setActiveUnit] = useState(0);
  const [formError, setFormError] = useState("");
  const [previewField, setPreviewField] = useState<"topics" | "learning_outcomes" | null>(null);

  const subjectsQuery = useQuery({
    queryKey: ["academic", "subjects"],
    queryFn: () => academicService.getSubjects(),
    enabled: !isEdit,
  });
  const sessionsQuery = useQuery({
    queryKey: ["academic", "sessions"],
    queryFn: () => academicService.getSessions(),
  });
  const syllabusQuery = useQuery({
    queryKey: ["academic", "syllabus", id],
    queryFn: () => academicStructureService.getSyllabus(id),
    enabled: isEdit && Number.isFinite(id) && id > 0,
  });

  const subjects = subjectsQuery.data?.subjects ?? EMPTY_LIST;
  const sessions = sessionsQuery.data?.sessions ?? EMPTY_LIST;

  useEffect(() => {
    let cancelled = false;

    // Defer query-to-form hydration until after the effect has completed. This
    // avoids a synchronous state update inside the effect while keeping the
    // editor's local draft state independent from React Query's cache.
    queueMicrotask(() => {
      if (cancelled) return;

      if (isEdit && syllabusQuery.data?.syllabus) {
        const syllabus = syllabusQuery.data.syllabus;
        setForm({
          subject_id: syllabus.subject_id,
          academic_session_id: syllabus.academic_session_id,
          version: syllabus.version,
          title: syllabus.title,
          units: syllabus.units?.length
            ? [...syllabus.units].sort((a, b) => a.position - b.position).map((unit, index) => ({ ...unit, position: index + 1 }))
            : [makeUnit(1)],
        });
      } else if (!isEdit && subjects.length && form.subject_id === 0) {
        setForm((current) => ({
          ...current,
          subject_id: subjects[0].id,
          academic_session_id: sessions.find((session: AcademicSession) => session.is_active)?.id ?? null,
        }));
      }
    });

    return () => { cancelled = true; };
  }, [isEdit, syllabusQuery.data, subjects, sessions, form.subject_id]);

  const currentUnit = form.units[activeUnit] ?? null;
  const orderedUnits = useMemo(
    () => form.units.map((unit, index) => ({ ...unit, position: index + 1 })),
    [form.units],
  );

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        subject_id: form.subject_id,
        academic_session_id: form.academic_session_id,
        version: form.version.trim(),
        title: form.title.trim(),
        units: orderedUnits.map((unit) => ({
          ...unit,
          unit_number: unit.unit_number.trim(),
          title: unit.title.trim(),
          prescribed_hours: Number(unit.prescribed_hours) || 0,
        })),
      };
      return isEdit
        ? academicStructureService.updateSyllabus(id, payload as UpdateSyllabusPayload)
        : academicStructureService.createSyllabus(payload as CreateSyllabusPayload);
    },
    onSuccess: async (response: { syllabus?: Syllabus }) => {
      await queryClient.invalidateQueries({ queryKey: ["academic", "syllabi"] });
      toast.success("Syllabus draft saved.");
      const savedId = response.syllabus?.id ?? id;
      if (savedId) {
        await queryClient.invalidateQueries({ queryKey: ["academic", "syllabus", savedId] });
        navigate(`/institution/academic/syllabi/${savedId}`);
      } else {
        navigate("/institution/academic/syllabi");
      }
    },
    onError: (error) => setFormError(getApiErrorMessage(error, "Unable to save the syllabus.")),
  });

  const updateUnit = (index: number, patch: Partial<SyllabusUnit>) => {
    setForm((current) => ({
      ...current,
      units: current.units.map((unit, unitIndex) => unitIndex === index ? { ...unit, ...patch } : unit),
    }));
  };

  const addUnit = () => {
    setForm((current) => {
      const next = [...current.units, makeUnit(current.units.length + 1)];
      setActiveUnit(next.length - 1);
      return { ...current, units: next };
    });
  };

  const removeUnit = (index: number) => {
    setForm((current) => {
      const next = current.units.filter((_, unitIndex) => unitIndex !== index)
        .map((unit, unitIndex) => ({ ...unit, position: unitIndex + 1 }));
      setActiveUnit(Math.max(0, Math.min(index, next.length - 1)));
      return { ...current, units: next.length ? next : [makeUnit(1)] };
    });
  };

  const moveUnit = (index: number, direction: -1 | 1) => {
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.units.length) return current;
      const next = [...current.units];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, units: next.map((unit, unitIndex) => ({ ...unit, position: unitIndex + 1 })) };
    });
    setActiveUnit(index + direction);
  };

  const insertMarkdown = (field: "topics" | "learning_outcomes", token: string, suffix = token) => {
    if (!currentUnit) return;
    const current = String(currentUnit[field] ?? "");
    updateUnit(activeUnit, { [field]: `${current}${current ? "\n" : ""}${token}${suffix === token ? "" : `text${suffix}`}` });
  };

  if (!canManage) {
    return <Alert tone="error">You do not have permission to edit syllabi.</Alert>;
  }
  if (isEdit && syllabusQuery.isLoading) return <div className="institution-page-loading">Loading syllabus...</div>;
  if (isEdit && (syllabusQuery.isError || !syllabusQuery.data?.syllabus)) {
    return <Alert tone="error">Unable to load this syllabus. <OolaButton type="button" onClick={() => void syllabusQuery.refetch()}>Retry</OolaButton></Alert>;
  }
  if (isEdit && syllabusQuery.data?.syllabus.status !== "draft") {
    return (
      <div className="academic-syllabus-page">
        <Alert tone="warning">Only draft syllabi can be edited. This syllabus is currently {syllabusQuery.data?.syllabus.status.replace("_", " ")}.</Alert>
        <Button type="button" variant="secondary" onClick={() => navigate(`/institution/academic/syllabi/${id}`)}>Return to syllabus</Button>
      </div>
    );
  }

  return (
    <div className="academic-syllabus-page">
      <div className="academic-syllabus-page__toolbar">
        <Button type="button" variant="secondary" onClick={() => navigate("/institution/academic/syllabi")}>
          <ArrowLeft size={16} /> Back to syllabi
        </Button>
        <div>
          <h1>{isEdit ? "Edit Syllabus Draft" : "Create Syllabus"}</h1>
          <p>Build and organise the syllabus content. Changes remain in draft until submitted for review.</p>
        </div>
        <Button type="button" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.subject_id}>
          <Save size={16} /> {saveMutation.isPending ? "Saving..." : "Save draft"}
        </Button>
      </div>

      {formError && <Alert tone="error">{formError}</Alert>}
      <section className="academic-syllabus-metadata">
        <FormField label="Subject" htmlFor="syllabus-subject" required>
          <select id="syllabus-subject" className="filter-select" value={form.subject_id} disabled={isEdit}
            onChange={(event) => setForm((current) => ({ ...current, subject_id: Number(event.target.value) }))}>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} — {subject.name}</option>)}
            {isEdit && syllabusQuery.data?.syllabus.subject && (
              <option value={form.subject_id}>{syllabusQuery.data.syllabus.subject.code} — {syllabusQuery.data.syllabus.subject.name}</option>
            )}
          </select>
        </FormField>
        <FormField label="Academic session" htmlFor="syllabus-session">
          <select id="syllabus-session" className="filter-select" value={form.academic_session_id ?? ""}
            onChange={(event) => setForm((current) => ({ ...current, academic_session_id: event.target.value ? Number(event.target.value) : null }))}>
            <option value="">All sessions</option>
            {sessions.map((session: AcademicSession) => <option key={session.id} value={session.id}>{session.code} — {session.name}</option>)}
          </select>
        </FormField>
        <FormField label="Version" htmlFor="syllabus-version" required>
          <Input id="syllabus-version" value={form.version} onChange={(event) => setForm((current) => ({ ...current, version: event.target.value }))} placeholder="2026.1" />
        </FormField>
        <FormField label="Syllabus title" htmlFor="syllabus-title" required>
          <Input id="syllabus-title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Course syllabus title" />
        </FormField>
      </section>

      <div className="academic-syllabus-editor-layout">
        <aside className="academic-syllabus-unit-nav">
          <div className="academic-syllabus-unit-nav__header">
            <strong>Course units</strong>
            <Button type="button" size="sm" variant="secondary" onClick={addUnit}><Plus size={15} /> Add</Button>
          </div>
          {form.units.map((unit, index) => (
            <OolaButton type="button" key={`${unit.id ?? "new"}-${index}`}
              className={`academic-syllabus-unit-nav__item${activeUnit === index ? " is-active" : ""}`}
              onClick={() => setActiveUnit(index)}>
              <span>Unit {unit.unit_number || index + 1}</span>
              <small>{unit.title || "Untitled unit"}</small>
            </OolaButton>
          ))}
        </aside>

        <main className="academic-syllabus-unit-workspace">
          {currentUnit && (
            <>
              <div className="academic-syllabus-unit-workspace__heading">
                <div><span className="academic-syllabus-eyebrow">UNIT {activeUnit + 1} OF {form.units.length}</span><h2>Unit content</h2></div>
                <div className="academic-syllabus-unit-actions">
                  <Button type="button" size="sm" variant="secondary" disabled={activeUnit === 0} onClick={() => moveUnit(activeUnit, -1)}><ArrowUp size={14} /> Move up</Button>
                  <Button type="button" size="sm" variant="secondary" disabled={activeUnit === form.units.length - 1} onClick={() => moveUnit(activeUnit, 1)}><ArrowDown size={14} /> Move down</Button>
                  <Button type="button" size="sm" variant="danger" onClick={() => removeUnit(activeUnit)}><Trash2 size={14} /> Remove</Button>
                </div>
              </div>
              <div className="academic-syllabus-unit-fields">
                <FormField label="Unit number" htmlFor="syllabus-unit-number" required>
                  <Input id="syllabus-unit-number" value={currentUnit.unit_number} onChange={(event) => updateUnit(activeUnit, { unit_number: event.target.value })} />
                </FormField>
                <FormField label="Unit title" htmlFor="syllabus-unit-title" required>
                  <Input id="syllabus-unit-title" value={currentUnit.title} onChange={(event) => updateUnit(activeUnit, { title: event.target.value })} />
                </FormField>
                <FormField label="Prescribed hours" htmlFor="syllabus-prescribed-hours">
                  <Input id="syllabus-prescribed-hours" type="number" min={0} max={500} value={currentUnit.prescribed_hours}
                    onChange={(event) => updateUnit(activeUnit, { prescribed_hours: Number(event.target.value) })} />
                </FormField>
              </div>

              <div className="academic-syllabus-content-field">
                <div className="academic-syllabus-content-field__heading"><div><h3>Topics</h3><p>Use Markdown-style formatting for headings, emphasis and lists.</p></div><Button type="button" size="sm" variant="secondary" onClick={() => setPreviewField(previewField === "topics" ? null : "topics")}><Eye size={14} /> {previewField === "topics" ? "Hide preview" : "Preview"}</Button></div>
                <div className="academic-syllabus-markdown-toolbar">
                  <OolaButton type="button" title="Heading" onClick={() => insertMarkdown("topics", "## ")}><Heading2 size={15} /></OolaButton>
                  <OolaButton type="button" title="Bold" onClick={() => insertMarkdown("topics", "**", "**")}><Bold size={15} /></OolaButton>
                  <OolaButton type="button" title="Italic" onClick={() => insertMarkdown("topics", "*", "*")}><Italic size={15} /></OolaButton>
                  <OolaButton type="button" title="Bulleted list" onClick={() => insertMarkdown("topics", "- ")}><List size={15} /></OolaButton>
                  <OolaButton type="button" title="Numbered list" onClick={() => insertMarkdown("topics", "1. ")}><ListOrdered size={15} /></OolaButton>
                  <OolaButton type="button" title="Code" onClick={() => insertMarkdown("topics", "`", "`")}><Code2 size={15} /></OolaButton>
                </div>
                <Textarea rows={9} value={currentUnit.topics ?? ""} onChange={(event) => updateUnit(activeUnit, { topics: event.target.value })} placeholder="Enter topics, subtopics and teaching content..." />
                {previewField === "topics" && <pre className="academic-syllabus-markdown-preview">{currentUnit.topics || "Nothing to preview yet."}</pre>}
              </div>

              <div className="academic-syllabus-content-field">
                <div className="academic-syllabus-content-field__heading"><div><h3>Learning outcomes</h3><p>Describe what learners should know or be able to do after this unit.</p></div><Button type="button" size="sm" variant="secondary" onClick={() => setPreviewField(previewField === "learning_outcomes" ? null : "learning_outcomes")}><Eye size={14} /> {previewField === "learning_outcomes" ? "Hide preview" : "Preview"}</Button></div>
                <div className="academic-syllabus-markdown-toolbar">
                  <OolaButton type="button" title="Heading" onClick={() => insertMarkdown("learning_outcomes", "## ")}><Heading2 size={15} /></OolaButton>
                  <OolaButton type="button" title="Bold" onClick={() => insertMarkdown("learning_outcomes", "**", "**")}><Bold size={15} /></OolaButton>
                  <OolaButton type="button" title="Italic" onClick={() => insertMarkdown("learning_outcomes", "*", "*")}><Italic size={15} /></OolaButton>
                  <OolaButton type="button" title="Bulleted list" onClick={() => insertMarkdown("learning_outcomes", "- ")}><List size={15} /></OolaButton>
                  <OolaButton type="button" title="Numbered list" onClick={() => insertMarkdown("learning_outcomes", "1. ")}><ListOrdered size={15} /></OolaButton>
                </div>
                <Textarea rows={6} value={currentUnit.learning_outcomes ?? ""} onChange={(event) => updateUnit(activeUnit, { learning_outcomes: event.target.value })} placeholder="Enter measurable learning outcomes..." />
                {previewField === "learning_outcomes" && <pre className="academic-syllabus-markdown-preview">{currentUnit.learning_outcomes || "Nothing to preview yet."}</pre>}
              </div>
            </>
          )}
        </main>
      </div>
      <div className="academic-syllabus-editor-footer">
        <span>{form.units.length} unit(s) · Draft workspace</span>
        <Button type="button" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.subject_id}><Save size={16} /> Save draft</Button>
      </div>
    </div>
  );
};

export default SyllabusEditorPage;
