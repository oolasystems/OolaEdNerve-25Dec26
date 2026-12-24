import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Save, Eye, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { OolaButton } from "../../../components";
import {
  prnConfigurationService,
  type PrnCodeMapping,
  type StudentIdentifierConfiguration,
  type StudentIdentifierComponent,
  type StudentIdentifierComponentType,
} from "../../../shared/services/admission-service";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
const componentLabels: Record<StudentIdentifierComponentType, string> = {
  static: "Static prefix/text",
  year: "Admission year",
  level: "Programme level",
  faculty: "Faculty",
  school: "School",
  department: "Department",
  programme: "Programme",
  sequence: "Running sequence",
};
const newComponent = (
  type: StudentIdentifierComponentType,
): StudentIdentifierComponent => {
  if (type === "static") return { type, value: "U" };
  if (type === "year") return { type, format: "YYYY" };
  if (type === "sequence") return { type, length: 4 };
  return { type, use_mapping: false, mapping_required: false };
};
const emptyMapping = (): PrnCodeMapping => ({
  mapping_type: "programme",
  source_code: "",
  prn_code: "",
  label: "",
  is_active: true,
});

export default function AdmissionPrnConfigurationPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["admissions", "prn-config"],
    queryFn: prnConfigurationService.get,
  });
  const [draft, setDraft] = useState<StudentIdentifierConfiguration | null>(
    null,
  );
  const [mappingDraft, setMappingDraft] = useState<PrnCodeMapping[] | null>(
    null,
  );
  const [programmeId, setProgrammeId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [preview, setPreview] = useState<string | null>(null);

  const queryData = query.data;
  const config = draft ?? queryData?.configuration;
  const programmes = useMemo(
    () => queryData?.programme_options ?? [],
    [queryData?.programme_options],
  );
  const sessions = queryData?.session_options ?? [];

  // Build mapping candidates from each academic master independently. This deliberately
  // does not depend on applicant, application, enrolment, or programme relationships.
  const academicMasterMappings = useMemo<PrnCodeMapping[]>(() => {
    const masters = queryData?.academic_master_options;
    const rule = draft ?? queryData?.configuration;
    const order: PrnCodeMapping["mapping_type"][] = [
      "level",
      "faculty",
      "school",
      "department",
      "programme",
    ];
    const requiredTypes = new Set(
      (rule?.components ?? [])
        .filter(
          (component) =>
            order.includes(component.type as PrnCodeMapping["mapping_type"]) &&
            component.use_mapping,
        )
        .map((component) => component.type as PrnCodeMapping["mapping_type"]),
    );
    const sourceRows: Array<{
      mapping_type: PrnCodeMapping["mapping_type"];
      code: string;
      name: string;
    }> = [];
    if (requiredTypes.has("level"))
      (masters?.levels ?? []).forEach((x) =>
        sourceRows.push({ mapping_type: "level", code: x.code, name: x.name }),
      );
    if (requiredTypes.has("faculty"))
      (masters?.faculties ?? []).forEach((x) =>
        sourceRows.push({
          mapping_type: "faculty",
          code: x.code,
          name: x.name,
        }),
      );
    if (requiredTypes.has("school"))
      (masters?.schools ?? []).forEach((x) =>
        sourceRows.push({ mapping_type: "school", code: x.code, name: x.name }),
      );
    if (requiredTypes.has("department"))
      (masters?.departments ?? []).forEach((x) =>
        sourceRows.push({
          mapping_type: "department",
          code: x.code,
          name: x.name,
        }),
      );
    if (requiredTypes.has("programme"))
      (masters?.programmes ?? []).forEach((x) =>
        sourceRows.push({
          mapping_type: "programme",
          code: x.code,
          name: x.name,
        }),
      );

    const savedByKey = new Map<string, PrnCodeMapping>(
      (queryData?.mappings ?? []).map((item) => [
        `${item.mapping_type}:${item.source_code.trim().toUpperCase()}`,
        item,
      ]),
    );
    const seen = new Set<string>();
    return sourceRows
      .flatMap((source) => {
        const sourceCode = String(source.code ?? "").trim();
        if (!sourceCode) return [];
        const key = `${source.mapping_type}:${sourceCode.toUpperCase()}`;
        if (seen.has(key)) return [];
        seen.add(key);
        const existing = savedByKey.get(key);
        return [
          existing
            ? { ...existing, label: source.name || existing.label }
            : {
                mapping_type: source.mapping_type,
                source_code: sourceCode,
                prn_code: sourceCode,
                label: source.name,
                is_active: true,
              },
        ];
      })
      .sort(
        (a, b) =>
          order.indexOf(a.mapping_type) - order.indexOf(b.mapping_type) ||
          a.source_code.localeCompare(b.source_code),
      );
  }, [queryData, draft]);

  // The editable mapping list is the user's draft when present; otherwise it
  // reflects the mappings generated from the academic master records.
  const mappings = mappingDraft ?? academicMasterMappings;

  const selectedProgramme = useMemo(
    () => programmes.find((p) => String(p.id) === programmeId),
    [programmes, programmeId],
  );

  const configMutation = useMutation({
    mutationFn: async (value: StudentIdentifierConfiguration) => {
      const savedRule = await prnConfigurationService.saveConfiguration(value);
      const requiredTypes = new Set(
        value.components
          .filter(
            (component) =>
              [
                "level",
                "faculty",
                "school",
                "department",
                "programme",
              ].includes(component.type) && component.use_mapping,
          )
          .map((component) => component.type as PrnCodeMapping["mapping_type"]),
      );
      const mappingsToSave = (mappingDraft ?? academicMasterMappings).filter(
        (mapping) => requiredTypes.has(mapping.mapping_type),
      );
      const savedMappings = mappingsToSave.length
        ? await prnConfigurationService.saveMappings(mappingsToSave)
        : null;
      return { savedRule, savedMappings };
    },
    onSuccess: async () => {
      setDraft(null);
      setMappingDraft(null);
      await qc.invalidateQueries({ queryKey: ["admissions", "prn-config"] });
      toast.success("Identifier rule and required code mappings saved.");
    },
    onError: (e) =>
      toast.error(
        getApiErrorMessage(
          e,
          "Unable to save the identifier rule and its mappings.",
        ),
      ),
  });
  const mappingMutation = useMutation({
    mutationFn: (value: PrnCodeMapping[]) =>
      prnConfigurationService.saveMappings(value),
    onSuccess: async () => {
      setMappingDraft(null);
      await qc.invalidateQueries({ queryKey: ["admissions", "prn-config"] });
      toast.success("Identifier code mappings saved.");
    },
    onError: (e) =>
      toast.error(getApiErrorMessage(e, "Unable to save code mappings.")),
  });
  const previewMutation = useMutation({
    mutationFn: () =>
      prnConfigurationService.preview({
        programme_id: Number(programmeId),
        academic_session_id: Number(sessionId),
        admission_year: Number(year),
      }),
    onSuccess: (result) => setPreview(result.identifier),
    onError: (e) => {
      setPreview(null);
      toast.error(getApiErrorMessage(e, "Unable to preview this identifier."));
    },
  });

  const updateConfig = (patch: Partial<StudentIdentifierConfiguration>) => {
    if (config) setDraft({ ...config, ...patch });
  };
  const updateComponent = (
    index: number,
    patch: Partial<StudentIdentifierComponent>,
  ) => {
    if (!config) return;
    const components = config.components.map((item, i) =>
      i === index ? { ...item, ...patch } : item,
    );
    setDraft({ ...config, components });
  };
  const addComponent = (type: StudentIdentifierComponentType) => {
    if (!config) return;
    if (
      type === "sequence" &&
      config.components.some((c) => c.type === "sequence")
    ) {
      toast.error("Only one sequence component is allowed.");
      return;
    }
    if (type === "year" && config.components.some((c) => c.type === "year")) {
      toast.error("Only one year component is allowed.");
      return;
    }
    setDraft({
      ...config,
      components: [...config.components, newComponent(type)],
    });
  };
  const moveComponent = (index: number, direction: -1 | 1) => {
    if (!config) return;
    const components = [...config.components];
    const target = index + direction;
    if (target < 0 || target >= components.length) return;
    [components[index], components[target]] = [
      components[target],
      components[index],
    ];
    setDraft({ ...config, components });
  };
  const removeComponent = (index: number) => {
    if (config)
      setDraft({
        ...config,
        components: config.components.filter((_, i) => i !== index),
      });
  };
  const updateMapping = (index: number, patch: Partial<PrnCodeMapping>) => {
    setMappingDraft(
      (mappingDraft ?? mappings).map((m, i) =>
        i === index ? { ...m, ...patch } : m,
      ),
    );
  };

  if (query.isLoading)
    return (
      <div className="page-content">
        <p>Loading identifier configuration…</p>
      </div>
    );
  if (query.isError || !config)
    return (
      <div className="page-content">
        <p>
          Unable to load identifier configuration. Check permissions and try
          again.
        </p>
      </div>
    );

  const previewReady =
    !!programmeId &&
    !!sessionId &&
    Number(year) >= 2000 &&
    Number(year) <= 2099;

  return (
    <div className="page-content prn-config-page">
      <div className="page-header">
        <div>
          <h1>Student Identifier Configuration</h1>
          <p>
            Configure the institution's PRN format. The same engine supports
            different university numbering policies.
          </p>
        </div>
        <button
          className="btn btn-primary"
          disabled={configMutation.isPending}
          onClick={() => configMutation.mutate(config)}
        >
          <Save size={16} />{" "}
          {configMutation.isPending ? "Saving…" : "Save Rule"}
        </button>
      </div>

      <section className="prn-panel">
        <div className="prn-panel-heading">
          <div>
            <h2>Institution-wide identifier rule</h2>
            <p>
              Choose components, their order, year format and sequence
              behaviour.
            </p>
          </div>
        </div>
        <div className="prn-rule-settings">
          <label className="prn-check">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => updateConfig({ enabled: e.target.checked })}
            />{" "}
            Enable automatic PRN generation
          </label>
          <label>
            Identifier label
            <input
              value={config.label}
              onChange={(e) => updateConfig({ label: e.target.value })}
              placeholder="Permanent Registration Number"
            />
          </label>
          <label>
            Default separator
            <input
              maxLength={5}
              value={config.separator}
              onChange={(e) => updateConfig({ separator: e.target.value })}
              placeholder="-"
            />
          </label>
          <label>
            Sequence starting value
            <input
              type="number"
              min={1}
              value={config.sequence.start}
              onChange={(e) =>
                updateConfig({
                  sequence: {
                    ...config.sequence,
                    start: Math.max(1, Number(e.target.value)),
                  },
                })
              }
            />
          </label>
          <label>
            Sequence length
            <input
              type="number"
              min={1}
              max={18}
              value={config.sequence.length}
              onChange={(e) =>
                updateConfig({
                  sequence: {
                    ...config.sequence,
                    length: Math.min(18, Math.max(1, Number(e.target.value))),
                  },
                })
              }
            />
          </label>
          <label>
            Sequence resets by
            <select
              value={config.sequence.scope.join(",")}
              onChange={(e) =>
                updateConfig({
                  sequence: {
                    ...config.sequence,
                    scope: e.target.value ? e.target.value.split(",") : [],
                  },
                })
              }
            >
              <option value="">Institution-wide</option>
              <option value="year">Admission year</option>
              <option value="year,programme">Year + programme</option>
              <option value="year,school,programme">
                Year + school + programme
              </option>
              <option value="year,department">Year + department</option>
            </select>
          </label>
        </div>

        <div className="prn-panel-heading prn-components-heading">
          <div>
            <h2>Identifier components</h2>
            <p>
              Arrange the components in the exact order required by the
              institution.
            </p>
          </div>
          <div className="prn-add-component">
            <select id="prn-component-type" defaultValue="programme">
              {Object.entries(componentLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button
              className="btn btn-secondary"
              onClick={() => {
                const el = document.getElementById(
                  "prn-component-type",
                ) as HTMLSelectElement | null;
                if (el)
                  addComponent(el.value as StudentIdentifierComponentType);
              }}
            >
              <Plus size={15} /> Add component
            </button>
          </div>
        </div>
        <div className="prn-component-list">
          {config.components.map((component, index) => (
            <div
              className="prn-component-row"
              key={`${component.type}-${index}`}
            >
              <div className="prn-component-order">
                <button
                  aria-label="Move component up"
                  disabled={index === 0}
                  onClick={() => moveComponent(index, -1)}
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  aria-label="Move component down"
                  disabled={index === config.components.length - 1}
                  onClick={() => moveComponent(index, 1)}
                >
                  <ArrowDown size={15} />
                </button>
                <strong>{index + 1}</strong>
              </div>
              <div className="prn-component-fields">
                <strong>{componentLabels[component.type]}</strong>
                {component.type === "static" && (
                  <label>
                    Value
                    <input
                      value={component.value ?? ""}
                      onChange={(e) =>
                        updateComponent(index, { value: e.target.value })
                      }
                    />
                  </label>
                )}
                {component.type === "year" && (
                  <label>
                    Year format
                    <select
                      value={component.format ?? "YYYY"}
                      onChange={(e) =>
                        updateComponent(index, {
                          format: e.target.value as "YY" | "YYYY",
                        })
                      }
                    >
                      <option value="YY">YY (2 digits)</option>
                      <option value="YYYY">YYYY (4 digits)</option>
                    </select>
                  </label>
                )}
                {component.type === "sequence" && (
                  <label>
                    Sequence digits
                    <input
                      type="number"
                      min={1}
                      max={18}
                      value={component.length ?? config.sequence.length}
                      onChange={(e) =>
                        updateComponent(index, {
                          length: Math.min(
                            18,
                            Math.max(1, Number(e.target.value)),
                          ),
                        })
                      }
                    />
                  </label>
                )}
                {[
                  "level",
                  "faculty",
                  "school",
                  "department",
                  "programme",
                ].includes(component.type) && (
                  <>
                    <label className="prn-check">
                      <input
                        type="checkbox"
                        checked={!!component.use_mapping}
                        onChange={(e) =>
                          updateComponent(index, {
                            use_mapping: e.target.checked,
                            mapping_required: e.target.checked
                              ? !!component.mapping_required
                              : false,
                          })
                        }
                      />{" "}
                      Translate using official code mapping
                    </label>
                    {component.use_mapping && (
                      <label className="prn-check">
                        <input
                          type="checkbox"
                          checked={!!component.mapping_required}
                          onChange={(e) =>
                            updateComponent(index, {
                              mapping_required: e.target.checked,
                            })
                          }
                        />{" "}
                        Mapping is mandatory
                      </label>
                    )}
                  </>
                )}
                <label>
                  Separator before
                  <input
                    maxLength={5}
                    value={component.separator_before ?? config.separator}
                    onChange={(e) =>
                      updateComponent(index, {
                        separator_before: e.target.value,
                      })
                    }
                  />
                </label>
              </div>
              <button
                className="prn-icon-button"
                aria-label="Remove component"
                onClick={() => removeComponent(index)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {!config.components.length && (
            <p>Add components to define the PRN format.</p>
          )}
        </div>
        <div className="prn-rule-preview">
          <span>Rule structure</span>
          <strong>
            {config.components
              .map((c) =>
                c.type === "static"
                  ? c.value
                  : c.type === "year"
                    ? c.format
                    : c.type === "sequence"
                      ? "0".repeat(
                          Math.min(12, c.length ?? config.sequence.length),
                        )
                      : `{${c.type.toUpperCase()}}`,
              )
              .join(config.separator || "")}
          </strong>
        </div>
      </section>

      <section className="prn-panel">
        <div className="prn-panel-heading">
          <div>
            <h2>Official code mappings</h2>
            <p>
              Shows only codes used by mapped components in the PRN rule. Saving
              the rule refreshes this list automatically, without requiring a
              page reload.
            </p>
          </div>
          <OolaButton
            variant="secondary"
            onClick={() =>
              setMappingDraft([...(mappingDraft ?? mappings), emptyMapping()])
            }
          >
            <Plus size={15} /> Add mapping
          </OolaButton>
        </div>
        <p className="prn-hint">
          Candidates are loaded independently from the Faculty, School,
          Department, Programme and Level masters. Records are not dependent on
          applicants or programme relationships. Only components enabled for
          mapping in the PRN rule are listed, ordered Level → Faculty → School →
          Department → Programme.
        </p>
        <div className="prn-table-wrap">
          <table className="prn-table">
            <thead>
              <tr>
                <th>Academic component</th>
                <th>Source code</th>
                <th>Official PRN code</th>
                <th>Description</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {mappings.map((m, i) => (
                <tr key={m.id ?? `new-${i}`}>
                  <td>
                    <select
                      value={m.mapping_type}
                      onChange={(e) =>
                        updateMapping(i, {
                          mapping_type: e.target
                            .value as PrnCodeMapping["mapping_type"],
                        })
                      }
                    >
                      {(
                        [
                          "level",
                          "faculty",
                          "school",
                          "department",
                          "programme",
                        ] as const
                      ).map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      value={m.source_code}
                      onChange={(e) =>
                        updateMapping(i, {
                          source_code: e.target.value.toUpperCase(),
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      value={m.prn_code}
                      onChange={(e) =>
                        updateMapping(i, { prn_code: e.target.value })
                      }
                    />
                  </td>
                  <td>
                    <input
                      value={m.label ?? ""}
                      onChange={(e) =>
                        updateMapping(i, { label: e.target.value })
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      checked={m.is_active}
                      onChange={(e) =>
                        updateMapping(i, { is_active: e.target.checked })
                      }
                    />
                  </td>
                  <td>
                    <button
                      className="prn-icon-button"
                      aria-label="Remove mapping"
                      onClick={() =>
                        setMappingDraft(mappings.filter((_, j) => j !== i))
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {!mappings.length && (
                <tr>
                  <td colSpan={6}>No official code mappings configured.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <button
          className="btn btn-secondary"
          disabled={mappingMutation.isPending}
          onClick={() => mappingMutation.mutate(mappings)}
        >
          <Save size={15} /> Save mappings
        </button>
      </section>

      <section className="prn-panel">
        <div className="prn-panel-heading">
          <div>
            <h2>
              <Eye size={17} /> Live PRN preview
            </h2>
            <p>
              Preview resolves the selected programme's actual academic
              hierarchy and configured mappings.
            </p>
          </div>
        </div>
        <div className="prn-preview-controls">
          <label>
            Programme
            <select
              value={programmeId}
              onChange={(e) => {
                setProgrammeId(e.target.value);
                setPreview(null);
              }}
            >
              <option value="">Select programme</option>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </label>
          <label>
            Academic session
            <select
              value={sessionId}
              onChange={(e) => {
                setSessionId(e.target.value);
                setPreview(null);
              }}
            >
              <option value="">Select session</option>
              {sessions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Admission year
            <input
              type="number"
              min="2000"
              max="2099"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </label>
          <button
            className="btn btn-secondary"
            disabled={!previewReady || previewMutation.isPending}
            onClick={() => previewMutation.mutate()}
          >
            <Eye size={15} /> Preview
          </button>
        </div>
        {selectedProgramme && (
          <p className="prn-hint">
            Resolved source: Level {selectedProgramme.level}; Faculty{" "}
            {selectedProgramme.faculty_code || "—"}; School{" "}
            {selectedProgramme.school_code || "—"}; Department{" "}
            {selectedProgramme.department_code || "—"}; Programme{" "}
            {selectedProgramme.code}.
          </p>
        )}
        {preview && (
          <div className="prn-preview-result">
            <span>Sample {config.label}</span>
            <strong>{preview}</strong>
          </div>
        )}
      </section>

      <section className="prn-panel">
        <div className="prn-panel-heading">
          <div>
            <h2>Configuration audit history</h2>
            <p>Recent rule and mapping changes.</p>
          </div>
        </div>
        <div className="prn-audit-list">
          {(query.data?.audit_history ?? []).map((item) => (
            <div className="prn-audit-row" key={item.id}>
              <div>
                <strong>{item.event.replaceAll(".", " ")}</strong>
                <span>
                  {item.description ?? "Identifier configuration changed"}
                </span>
              </div>
              <small>
                {item.actor_name ??
                  (item.actor_user_id
                    ? `User #${item.actor_user_id}`
                    : "System")}{" "}
                · {new Date(item.created_at).toLocaleString()}
              </small>
            </div>
          ))}
          {!query.data?.audit_history?.length && (
            <p>No identifier configuration changes recorded yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
