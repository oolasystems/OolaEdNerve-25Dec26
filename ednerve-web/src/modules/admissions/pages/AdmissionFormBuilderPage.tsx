import { OolaAlert, OolaBadge, OolaFormField, OolaInput } from "../../../components";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Send, Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { admissionService } from "../../../shared/services/admission-service";
import type {
  AdmissionFormField,
  AdmissionFormSection,
  AdmissionFormTemplate,
  AdmissionFormLevel,
  AdmissionFormVersion,
} from "../../../shared/services/admission-service";
import { Button,
  Card,
  Select } from "../../../shared/ui";
import { academicService } from "../../../shared/services/academic-service";

type Field = AdmissionFormField;
type Section = AdmissionFormSection;
const newSection = (): Section => ({
  section_key: `section_${Date.now()}`,
  title: "New section",
  description: "",
  is_visible: true,
  is_required: false,
  fields: [],
});
const newField = (): Field => ({
  field_key: `custom_${Date.now()}`,
  label: "New field",
  field_type: "text",
  help_text: "",
  is_required: false,
  is_visible: true,
  is_applicant_editable: true,
  is_sensitive: false,
  options: [],
});
const normalise = (sections: Section[]): Section[] =>
  sections.map((section) => ({
    ...section,
    description: section.description ?? "",
    fields: (section.fields ?? []).map((field: Field) => ({
      ...field,
      help_text: field.help_text ?? "",
      options: (field.options ?? []).map((option) => ({
        value: option.value,
        label: option.label,
      })),
    })),
  }));
export default function AdmissionFormBuilderPage() {
  const qc = useQueryClient();
  const templatesQuery = useQuery({
    queryKey: ["admissions", "form-templates"],
    queryFn: () => admissionService.getFormTemplates(),
  });
  const programmesQuery = useQuery({
    queryKey: ["academic", "programmes"],
    queryFn: () => academicService.getProgrammes(),
  });
  const intakesQuery = useQuery({
    queryKey: ["admissions", "intakes"],
    queryFn: () => admissionService.getIntakes(),
  });
  const [selected, setSelected] = useState<number | null>(null);
  const [versionId, setVersionId] = useState<number | null>(null);
  const detailQuery = useQuery({
    queryKey: ["admissions", "form-template", selected, versionId],
    queryFn: () =>
      admissionService.getFormTemplate(selected!, versionId ?? undefined),
    enabled: selected !== null,
  });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState<"UG" | "PG" | "PHD">("UG");
  const [code, setCode] = useState("");
  const [programmeId, setProgrammeId] = useState("");
  const [intakeId, setIntakeId] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  const templates = templatesQuery.data?.templates ?? [];
  const detail = detailQuery.data;
  const selectedTemplate = templates.find(
    (template: AdmissionFormTemplate) => template.id === selected,
  );
  const openTemplate = async (id: number, ver?: number) => {
    setSelected(id);
    setVersionId(ver ?? null);
  };
  const create = useMutation({
    mutationFn: () =>
      admissionService.createFormTemplate({
        code,
        name,
        description,
        admission_level: level,
        programme_id: programmeId ? Number(programmeId) : null,
        intake_id: intakeId ? Number(intakeId) : null,
      }),
    onSuccess: async (r) => {
      toast.success("Template created");
      await qc.invalidateQueries({
        queryKey: ["admissions", "form-templates"],
      });
      setName("");
      setCode("");
      setDescription("");
      await openTemplate(r.template_id);
    },
  });
  const save = useMutation({
    mutationFn: () => {
      if (selected === null || !detail) {
        throw new Error("Select a form template before saving.");
      }

      return admissionService.saveFormTemplate(selected, detail.version.id, {
        name: detail.template.name,
        description: detail.template.description ?? undefined,
        sections,
      });
    },
    onSuccess: async () => {
      toast.success("Draft saved");
      await qc.invalidateQueries({
        queryKey: ["admissions", "form-template", selected, versionId],
      });
      await qc.invalidateQueries({
        queryKey: ["admissions", "form-templates"],
      });
    },
  });
  const newVersion = useMutation({
    mutationFn: () => admissionService.createFormVersion(selected!),
    onSuccess: async (r) => {
      toast.success("New draft version created");
      setVersionId(r.version_id);
      await qc.invalidateQueries({
        queryKey: ["admissions", "form-templates"],
      });
    },
  });
  const publish = useMutation({
    mutationFn: () => {
      if (selected === null || !detail) {
        throw new Error("Select a form template before publishing.");
      }

      return admissionService.publishFormVersion(selected, detail.version.id);
    },
    onSuccess: async () => {
      toast.success("Form version published");
      await qc.invalidateQueries({
        queryKey: ["admissions", "form-templates"],
      });
      await qc.invalidateQueries({
        queryKey: ["admissions", "form-template", selected, versionId],
      });
    },
  });
  const updateSection = (i: number, patch: Partial<Section>) =>
    setSections((old) => old.map((s, n) => (n === i ? { ...s, ...patch } : s)));
  const updateField = (si: number, fi: number, patch: Partial<Field>) =>
    setSections((old) =>
      old.map((s, i) =>
        i !== si
          ? s
          : {
              ...s,
              fields: s.fields.map((f, j) =>
                j === fi ? { ...f, ...patch } : f,
              ),
            },
      ),
    );
  const addField = (si: number) =>
    setSections((old) =>
      old.map((s, i) =>
        i === si ? { ...s, fields: [...s.fields, newField()] } : s,
      ),
    );
  // Synchronize editor state with the selected server version during render.
  // This guarded update runs only when the selected template/version changes.
  const hydratedKey = `${selected ?? 0}:${detail?.version?.id ?? 0}`;
  const [lastHydrated, setLastHydrated] = useState("");
  if (detail && hydratedKey !== lastHydrated) {
    setSections(normalise(detail.sections ?? []));
    setName(detail.template.name);
    setDescription(detail.template.description ?? "");
    setLastHydrated(hydratedKey);
  }
  const editable = detail?.version?.status === "draft";
  return (
    <div className="admissions-page">
      <header className="admissions-page-header">
        <div>
          <h1>Admission Form Builder</h1>
          <p>
            Configure versioned application forms for UG, PG and PhD programmes.
          </p>
        </div>
      </header>
      <div className="admissions-form-builder-layout">
        <Card>
          <div className="admissions-form-builder-list-head">
            <h2>Form templates</h2>
            <div>
              <OolaBadge>{templates.length}</OolaBadge>{" "}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSelected(null);
                  setVersionId(null);
                }}
              >
                <Plus size={14} /> New
              </Button>
            </div>
          </div>
          {templates.map((t: AdmissionFormTemplate) => (
            <button
              key={t.id}
              className={`admissions-form-template-item ${selected === t.id ? "active" : ""}`}
              onClick={() => openTemplate(t.id)}
            >
              <span>
                <strong>{t.name}</strong>
                <small>
                  {t.programme_name ?? "All programmes"} ·{" "}
                  {t.intake_name ?? t.programme_level ?? t.status}
                </small>
              </span>
              <OolaBadge>{t.status}</OolaBadge>
            </button>
          ))}
          {templates.length === 0 && <p>No form templates yet.</p>}
        </Card>
        <main className="admissions-form-builder-main">
          {!selected && (
            <Card>
              <h2>Create admission form</h2>
              <div className="admissions-form-builder-grid">
                <OolaFormField label="Template name" htmlFor="form-name">
                  <OolaInput
                    id="form-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. UG Admission Form"
                  />
                </OolaFormField>
                <OolaFormField label="Template code" htmlFor="form-code">
                  <OolaInput
                    id="form-code"
                    value={code}
                    onChange={(e) =>
                      setCode(
                        e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9_-]/g, ""),
                      )
                    }
                    placeholder="UG-ADMISSION"
                  />
                </OolaFormField>
                <OolaFormField label="Admission level" htmlFor="form-level">
                  <Select
                    id="form-level"
                    value={level}
                    onChange={(e) =>
                      setLevel(e.target.value as AdmissionFormLevel)
                    }
                  >
                    <option value="UG">Undergraduate (UG)</option>
                    <option value="PG">Postgraduate (PG)</option>
                    <option value="PHD">Doctoral (PHD)</option>
                  </Select>
                </OolaFormField>
                <OolaFormField
                  label="Programme (optional)"
                  htmlFor="form-programme"
                >
                  <Select
                    id="form-programme"
                    value={programmeId}
                    onChange={(e) => setProgrammeId(e.target.value)}
                  >
                    <option value="">All programmes at this level</option>
                    {(programmesQuery.data?.programmes ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} – {p.name}
                      </option>
                    ))}
                  </Select>
                </OolaFormField>
                <OolaFormField label="Intake (optional)" htmlFor="form-intake">
                  <Select
                    id="form-intake"
                    value={intakeId}
                    onChange={(e) => setIntakeId(e.target.value)}
                  >
                    <option value="">Any intake</option>
                    {(intakesQuery.data?.intakes ?? []).map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </Select>
                </OolaFormField>
                <OolaFormField label="Description" htmlFor="form-description">
                  <OolaInput
                    id="form-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </OolaFormField>
              </div>
              <Button
                disabled={!name.trim() || !code.trim() || create.isPending}
                onClick={() => create.mutate()}
              >
                <Plus size={16} /> Create template
              </Button>
            </Card>
          )}
          {selected && detail && (
            <>
              <Card>
                <div className="admissions-form-builder-toolbar">
                  <div>
                    <h2>{detail.template.name}</h2>
                    <p>
                      {detail.template.description ??
                        "Configure sections and fields for this admission form."}
                    </p>
                    <OolaBadge>
                      {detail.version.status} · Version{" "}
                      {detail.version.version_number}
                    </OolaBadge>
                  </div>
                  <div className="admissions-form-builder-actions">
                    {detail.version.status === "published" && (
                      <Button
                        variant="secondary"
                        onClick={() => newVersion.mutate()}
                        disabled={newVersion.isPending}
                      >
                        <Copy size={15} /> New version
                      </Button>
                    )}
                    {editable && (
                      <>
                        <Button
                          variant="secondary"
                          onClick={() => save.mutate()}
                          disabled={save.isPending}
                        >
                          <Save size={15} /> Save draft
                        </Button>
                        <Button
                          onClick={() => publish.mutate()}
                          disabled={
                            publish.isPending ||
                            sections.every((s) => s.fields.length === 0)
                          }
                        >
                          <Send size={15} /> Publish
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <OolaFormField label="Version" htmlFor="form-version">
                  <Select
                    id="form-version"
                    value={String(detail.version.id)}
                    onChange={(e) =>
                      openTemplate(selected, Number(e.target.value))
                    }
                  >
                    {(selectedTemplate?.versions ?? []).map(
                      (v: AdmissionFormVersion) => (
                        <option key={v.id} value={v.id}>
                          Version {v.version_number} – {v.status}
                        </option>
                      ),
                    )}
                  </Select>
                </OolaFormField>
              </Card>
              {sections.map((section, si) => (
                <Card key={`${section.section_key}-${si}`}>
                  <div className="admissions-form-builder-section-head">
                    <OolaFormField
                      label="Section title"
                      htmlFor={`section-title-${si}`}
                    >
                      <OolaInput
                        id={`section-title-${si}`}
                        value={section.title}
                        disabled={!editable}
                        onChange={(e) =>
                          updateSection(si, { title: e.target.value })
                        }
                      />
                    </OolaFormField>
                    <OolaFormField
                      label="Section / step"
                      htmlFor={`section-key-${si}`}
                    >
                      <Select
                        id={`section-key-${si}`}
                        value={section.section_key}
                        disabled={!editable}
                        onChange={(e) =>
                          updateSection(si, { section_key: e.target.value })
                        }
                      >
                        {[
                          { v: "programme", l: "Programme" },
                          { v: "personal", l: "Personal" },
                          { v: "contact", l: "Contact" },
                          { v: "guardian", l: "Parent / Guardian" },
                          { v: "category", l: "Category" },
                          { v: "academic", l: "Academic" },
                          { v: "entrance", l: "Entrance Examination" },
                          { v: "experience", l: "Work Experience" },
                          { v: "research", l: "Research" },
                          { v: "documents", l: "Documents" },
                          { v: "declarations", l: "Declarations" },
                        ].map((o) => (
                          <option key={o.v} value={o.v}>
                            {o.l}
                          </option>
                        ))}
                      </Select>
                    </OolaFormField>
                    <label>
                      <input
                        type="checkbox"
                        checked={section.is_visible}
                        disabled={!editable}
                        onChange={(e) =>
                          updateSection(si, { is_visible: e.target.checked })
                        }
                      />{" "}
                      Visible
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={section.is_required}
                        disabled={!editable}
                        onChange={(e) =>
                          updateSection(si, { is_required: e.target.checked })
                        }
                      />{" "}
                      Required section
                    </label>
                    <Button
                      size="sm"
                      color="danger"
                      variant="ghost"
                      disabled={!editable}
                      onClick={() =>
                        setSections((old) => old.filter((_, i) => i !== si))
                      }
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                  {section.fields.map((field, fi) => (
                    <div
                      className="admissions-form-builder-field"
                      key={`${field.field_key}-${fi}`}
                    >
                      <OolaFormField
                        label="Field label"
                        htmlFor={`field-label-${si}-${fi}`}
                      >
                        <OolaInput
                          id={`field-label-${si}-${fi}`}
                          value={field.label}
                          disabled={!editable}
                          onChange={(e) =>
                            updateField(si, fi, { label: e.target.value })
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="Field key"
                        htmlFor={`field-key-${si}-${fi}`}
                      >
                        <OolaInput
                          id={`field-key-${si}-${fi}`}
                          value={field.field_key}
                          disabled={!editable}
                          onChange={(e) =>
                            updateField(si, fi, { field_key: e.target.value })
                          }
                        />
                      </OolaFormField>
                      <OolaFormField
                        label="Type"
                        htmlFor={`field-type-${si}-${fi}`}
                      >
                        <Select
                          id={`field-type-${si}-${fi}`}
                          value={field.field_type}
                          disabled={!editable}
                          onChange={(e) =>
                            updateField(si, fi, { field_type: e.target.value })
                          }
                        >
                          {[
                            "text",
                            "textarea",
                            "email",
                            "phone",
                            "number",
                            "date",
                            "select",
                            "radio",
                            "boolean",
                            "file",
                          ].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </Select>
                      </OolaFormField>
                      <OolaFormField
                        label="Help text"
                        htmlFor={`field-help-${si}-${fi}`}
                      >
                        <OolaInput
                          id={`field-help-${si}-${fi}`}
                          value={field.help_text ?? ""}
                          disabled={!editable}
                          onChange={(e) =>
                            updateField(si, fi, { help_text: e.target.value })
                          }
                        />
                      </OolaFormField>
                      <div className="admissions-form-builder-flags">
                        <label>
                          <input
                            type="checkbox"
                            checked={field.is_required}
                            disabled={!editable}
                            onChange={(e) =>
                              updateField(si, fi, {
                                is_required: e.target.checked,
                              })
                            }
                          />{" "}
                          Required
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={field.is_visible}
                            disabled={!editable}
                            onChange={(e) =>
                              updateField(si, fi, {
                                is_visible: e.target.checked,
                              })
                            }
                          />{" "}
                          Visible
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={field.is_applicant_editable}
                            disabled={!editable}
                            onChange={(e) =>
                              updateField(si, fi, {
                                is_applicant_editable: e.target.checked,
                              })
                            }
                          />{" "}
                          Applicant editable
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={field.is_sensitive}
                            disabled={!editable}
                            onChange={(e) =>
                              updateField(si, fi, {
                                is_sensitive: e.target.checked,
                              })
                            }
                          />{" "}
                          Sensitive
                        </label>
                        <Button
                          size="sm"
                          color="danger"
                          variant="ghost"
                          disabled={!editable}
                          onClick={() =>
                            setSections((old) =>
                              old.map((s, i) =>
                                i === si
                                  ? {
                                      ...s,
                                      fields: s.fields.filter(
                                        (_, j) => j !== fi,
                                      ),
                                    }
                                  : s,
                              ),
                            )
                          }
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                      {["select", "radio"].includes(field.field_type) && (
                        <OolaFormField
                          label="Options (one value|label per line)"
                          htmlFor={`field-options-${si}-${fi}`}
                        >
                          <textarea
                            id={`field-options-${si}-${fi}`}
                            className="admissions-eligibility-notes"
                            rows={3}
                            disabled={!editable}
                            value={field.options
                              .map((o) => `${o.value}|${o.label}`)
                              .join("\n")}
                            onChange={(e) =>
                              updateField(si, fi, {
                                options: e.target.value
                                  .split("\n")
                                  .filter(Boolean)
                                  .map((line) => {
                                    const [value, ...rest] = line.split("|");
                                    return {
                                      value: value.trim(),
                                      label:
                                        rest.join("|").trim() || value.trim(),
                                    };
                                  }),
                              })
                            }
                          />
                        </OolaFormField>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!editable}
                    onClick={() => addField(si)}
                  >
                    <Plus size={14} /> Add field
                  </Button>
                </Card>
              ))}
              <Button
                variant="secondary"
                disabled={!editable}
                onClick={() => setSections((old) => [...old, newSection()])}
              >
                <Plus size={15} /> Add section
              </Button>
              {!editable && (
                <OolaAlert role="alert" variant="info">
                  Published versions are read-only. Create a new version to make
                  changes.
                </OolaAlert>
              )}
            </>
          )}
          {selected && !detail && detailQuery.isLoading && (
            <p>Loading form definition…</p>
          )}
        </main>
      </div>
    </div>
  );
}
