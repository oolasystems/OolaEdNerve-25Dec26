import { OolaAlert, OolaBadge, OolaFormField, OolaInput } from "../../../components";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw, Save } from "lucide-react";
import {
  academicService,
} from "../../../shared/services/academic-service";
import {
  qualifyingRouteService,
  type ProgrammeQualifyingRoute,
  type InstitutionSubjectOption,
} from "../../../shared/services/admission-service";
import { Button,
  Spinner } from "../../../shared/ui";
import { getApiErrorMessage } from "../../../shared/lib/api-error";

export default function AdmissionQualifyingRoutesPage() {
  const client = useQueryClient();

  // ---------- Programmes ----------
  const programmesQuery = useQuery({
    queryKey: ["academic", "programmes"],
    queryFn: () => academicService.getProgrammes(),
  });
  const programmes = programmesQuery.data?.programmes ?? [];

  const [selectedProgrammeId, setSelectedProgrammeId] = useState<number | null>(
    null,
  );
  const selectedProgramme = programmes.find(
    (p) => p.id === selectedProgrammeId,
  );

  // ---------- Qualifying routes for selected programme ----------
  const routesQuery = useQuery({
    queryKey: ["admissions", "qualifying-routes", selectedProgrammeId],
    queryFn: () =>
      qualifyingRouteService.getRoutes(selectedProgrammeId!),
    enabled: selectedProgrammeId !== null,
  });

  // ---------- Institution subjects ----------
  const subjectsQuery = useQuery({
    queryKey: ["academic", "subjects", "active"],
    queryFn: () => qualifyingRouteService.getSubjects(),
  });

  // Local edit state: only the selected programme's routes are editable.
  const [editedRoutes, setEditedRoutes] = useState<
    ProgrammeQualifyingRoute[] | null
  >(null);
  const routes = editedRoutes ?? routesQuery.data?.routes ?? [];
  const updateRoutes = (
    updater: (current: ProgrammeQualifyingRoute[]) => ProgrammeQualifyingRoute[],
  ) =>
    setEditedRoutes((current) =>
      updater(current ?? routesQuery.data?.routes ?? []),
    );

  const changeProgramme = (programmeId: number) => {
    // Never carry unsaved edits from one programme into another programme's form.
    setEditedRoutes(null);
    setSelectedProgrammeId(programmeId);
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      qualifyingRouteService.saveRoutes(selectedProgrammeId!, routes),
    onSuccess: async () => {
      setEditedRoutes(null);
      toast.success("Qualifying routes saved.");
      await client.invalidateQueries({
        queryKey: ["admissions", "qualifying-routes", selectedProgrammeId],
      });
      await client.invalidateQueries({ queryKey: ["admissions", "eligibility"] });
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "Unable to save qualifying routes."),
      ),
  });

  const subjects = subjectsQuery.data?.subjects ?? [];

  const addRoute = () =>
    updateRoutes((current) => [
      ...current,
      {
        route_code: `ROUTE_${current.length + 1}`,
        route_name: "",
        qualification_level: "higher_secondary",
        entry_type: "regular",
        stream_or_discipline: "",
        minimum_percentage: null,
        is_active: true,
        subjects: [],
      },
    ]);

  const updateRoute = (index: number, patch: Partial<ProgrammeQualifyingRoute>) =>
    updateRoutes((current) =>
      current.map((route, i) =>
        i === index ? { ...route, ...patch } : route,
      ),
    );

  const addSubject = (routeIndex: number) =>
    updateRoutes((current) =>
      current.map((route, i) =>
        i === routeIndex
          ? {
              ...route,
              subjects: [
                ...route.subjects,
                {
                  subject_id: 0,
                  subject_code: "",
                  subject_name: "",
                  requirement_type: "required",
                  minimum_percentage: null,
                },
              ],
            }
          : route,
      ),
    );

  const updateSubject = (
    routeIndex: number,
    subjectIndex: number,
    patch: Partial<
      ProgrammeQualifyingRoute["subjects"][number]
    >,
  ) =>
    updateRoutes((current) =>
      current.map((route, i) =>
        i === routeIndex
          ? {
              ...route,
              subjects: route.subjects.map((subject, j) =>
                j === subjectIndex ? { ...subject, ...patch } : subject,
              ),
            }
          : route,
      ),
    );

  const removeSubject = (routeIndex: number, subjectIndex: number) =>
    updateRoutes((current) =>
      current.map((route, i) =>
        i === routeIndex
          ? {
              ...route,
              subjects: route.subjects.filter((_, j) => j !== subjectIndex),
            }
          : route,
      ),
    );

  const removeRoute = (index: number) =>
    updateRoutes((current) => current.filter((_, i) => i !== index));

  const hasChanges =
    editedRoutes !== null &&
    JSON.stringify(editedRoutes) !==
      JSON.stringify(routesQuery.data?.routes ?? []);

  // ---------- Render ----------
  if (programmesQuery.isLoading || subjectsQuery.isLoading) {
    return (
      <div className="dashboard-state">
        <Spinner size={22} />
        <p>Loading qualifying routes master...</p>
      </div>
    );
  }

  if (programmesQuery.isError || subjectsQuery.isError) {
    return (
      <div className="admissions-dashboard-state">
        <OolaAlert role="alert" variant="error">
          Unable to load programmes or subjects.{" "}
          {getApiErrorMessage(
            programmesQuery.error ?? subjectsQuery.error,
            "Unable to load reference data.",
          )}
        </OolaAlert>
        <Button variant="secondary" onClick={() => void programmesQuery.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (programmes.length === 0) {
    return (
      <div className="admissions-dashboard-state">
        <OolaAlert role="alert" variant="info">
          No programmes found. Create a programme first before configuring
          qualifying routes.
        </OolaAlert>
      </div>
    );
  }

  if (selectedProgrammeId === null) {
    return (
      <div className="admissions-qualifying-routes">
        <div className="admissions-overview-toolbar">
          <div>
            <h2>Programme Qualifying-Subject Master</h2>
            <p>
              Select a programme to view and configure its qualifying
              examination routes and required subjects.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => void programmesQuery.refetch()}
            disabled={programmesQuery.isFetching}
          >
            <RefreshCw size={15} /> Refresh
          </Button>
        </div>
        <div className="admissions-qualifying-routes-selector">
          <div className="admissions-qualifying-routes-programme-control">
            <label htmlFor="qualifying-routes-programme">Programme</label>
            <select
              id="qualifying-routes-programme"
              value={String(selectedProgrammeId ?? "")}
              onChange={(event) =>
                changeProgramme(Number(event.target.value))
              }
            >
            <option value="">Select a programme</option>
            {programmes.map((programme) => (
              <option key={programme.id} value={programme.id}>
                {programme.code} · {programme.name}
              </option>
            ))}
            </select>
          </div>
        </div>
        <div className="admissions-qualifying-routes-empty">
          <p>Select a programme to begin configuring qualifying routes.</p>
        </div>
      </div>
    );
  }

  if (routesQuery.isLoading) {
    return (
      <div className="dashboard-state">
        <Spinner size={22} />
        <p>Loading qualifying routes for {selectedProgramme?.name}...</p>
      </div>
    );
  }

  if (routesQuery.isError) {
    return (
      <div className="admissions-dashboard-state">
        <OolaAlert role="alert" variant="error">
          Unable to load qualifying routes for {selectedProgramme?.name}.
        </OolaAlert>
        <Button variant="secondary" onClick={() => void routesQuery.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const routeCount = routes.length;
  const activeCount = routes.filter((r) => r.is_active).length;

  return (
    <div className="admissions-qualifying-routes">
      <div className="admissions-overview-toolbar">
        <div>
          <h2>
            Programme Qualifying-Subject Master
          </h2>
          <p>
            Configure alternative qualifying routes for{" "}
            <strong>{selectedProgramme?.name}</strong>. Select subjects from
            the institution Subject Master. Every required subject must be
            present in the applicant's marksheet; any configured route may
            satisfy eligibility.
          </p>
        </div>
        <div className="admissions-qualifying-routes-toolbar-actions">
          <div className="admissions-qualifying-routes-programme-control">
            <label htmlFor="qualifying-routes-programme">Programme</label>
            <select
              id="qualifying-routes-programme"
              value={String(selectedProgrammeId ?? "")}
              onChange={(event) =>
                changeProgramme(Number(event.target.value))
              }
            >
            <option value="">Select a programme</option>
            {programmes.map((programme) => (
              <option key={programme.id} value={programme.id}>
                {programme.code} · {programme.name}
              </option>
            ))}
            </select>
          </div>
          <Button
            variant="secondary"
            onClick={() => void routesQuery.refetch()}
            disabled={routesQuery.isFetching || saveMutation.isPending}
          >
            <RefreshCw size={15} /> Refresh
          </Button>
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={
              !hasChanges ||
              saveMutation.isPending ||
              routes.some(
                (route) =>
                  !route.route_code.trim() ||
                  !route.route_name.trim() ||
                  route.subjects.some((subject) => !subject.subject_id),
              )
            }
          >
            <Save size={15} />
            {saveMutation.isPending ? "Saving..." : "Save qualifying routes"}
          </Button>
        </div>
      </div>

      <div className="admissions-qualifying-routes-summary">
        <OolaBadge variant={routeCount ? "success" : "warning"}>
          {routeCount} route{routeCount !== 1 ? "s" : ""}
        </OolaBadge>
        <OolaBadge variant={activeCount === routeCount && routeCount > 0 ? "success" : "warning"}>
          {activeCount} active
        </OolaBadge>
      </div>

      {subjects.length === 0 ? (
        <OolaAlert role="alert" variant="warning">
          No active subjects found. Add Physics, Chemistry, Mathematics and
          other qualifying subjects to the institution Subject Master first.
        </OolaAlert>
      ) : null}

      {routes.map((route, routeIndex) => (
        <div
          className="admissions-qualifying-routes-card"
          key={route.id ?? route.route_code}
        >
          <div className="admissions-qualifying-routes-card-header">
            <div className="admissions-qualifying-routes-card-heading">
              <h4>Route {routeIndex + 1}</h4>
              <OolaBadge
                variant={route.is_active ? "success" : "neutral"}
              >{route.is_active ? "Active" : "Inactive"}</OolaBadge>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => removeRoute(routeIndex)}
            >
              Remove route
            </Button>
          </div>
          <div className="admissions-qualifying-routes-form">
            <OolaFormField label="Route code" htmlFor={`qroute-code-${routeIndex}`}>
              <OolaInput
                id={`qroute-code-${routeIndex}`}
                value={route.route_code}
                onChange={(e) =>
                  updateRoute(routeIndex, { route_code: e.target.value })
                }
              />
            </OolaFormField>
            <OolaFormField label="Route name" htmlFor={`qroute-name-${routeIndex}`}>
              <OolaInput
                id={`qroute-name-${routeIndex}`}
                value={route.route_name}
                onChange={(e) =>
                  updateRoute(routeIndex, { route_name: e.target.value })
                }
                placeholder="e.g. Higher Secondary - Science (PCM)"
              />
            </OolaFormField>
            <OolaFormField label="Qualification level" htmlFor={`qroute-level-${routeIndex}`}>
              <select
                id={`qroute-level-${routeIndex}`}
                value={route.qualification_level}
                onChange={(e) =>
                  updateRoute(routeIndex, {
                    qualification_level: e.target.value,
                  })
                }
              >
                <option value="higher_secondary">
                  Higher Secondary / Class XII
                </option>
                <option value="diploma">Diploma</option>
                <option value="secondary">Secondary / Class X</option>
                <option value="undergraduate">Undergraduate</option>
                <option value="postgraduate">Postgraduate</option>
                <option value="other">Other</option>
              </select>
            </OolaFormField>
            <OolaFormField label="Admission route type" htmlFor={`qroute-entry-type-${routeIndex}`}>
              <select
                id={`qroute-entry-type-${routeIndex}`}
                value={route.entry_type}
                onChange={(e) =>
                  updateRoute(routeIndex, {
                    entry_type: e.target.value as "regular" | "lateral_entry",
                  })
                }
              >
                <option value="regular">Regular entry</option>
                <option value="lateral_entry">Lateral entry</option>
              </select>
            </OolaFormField>
            <OolaFormField label="Stream / discipline (optional)" htmlFor={`qroute-stream-${routeIndex}`}>
              <OolaInput
                id={`qroute-stream-${routeIndex}`}
                value={route.stream_or_discipline ?? ""}
                onChange={(e) =>
                  updateRoute(routeIndex, {
                    stream_or_discipline: e.target.value,
                  })
                }
                placeholder="e.g. Science, Engineering, Mechanical Engineering"
              />
            </OolaFormField>
            <OolaFormField label="Minimum aggregate percentage (optional)" htmlFor={`qroute-min-${routeIndex}`}>
              <OolaInput
                id={`qroute-min-${routeIndex}`}
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={route.minimum_percentage ?? ""}
                onChange={(e) =>
                  updateRoute(routeIndex, {
                    minimum_percentage:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </OolaFormField>
            <label className="admissions-qualifying-routes-checkbox">
              <input
                type="checkbox"
                checked={route.is_active}
                onChange={(e) =>
                  updateRoute(routeIndex, { is_active: e.target.checked })
                }
              />{" "}
              Active route
            </label>
          </div>

          <div className="admissions-qualifying-routes-subjects">
            <div className="admissions-qualifying-routes-subjects-header">
              <h5>Required / optional subjects</h5>
              <p>
                Required subjects must be present in the applicant's
                marksheet. Optional subjects are captured for reference and
                merit/tie-break use.
              </p>
              <Button size="sm" variant="secondary" onClick={() => addSubject(routeIndex)}>
                Add subject
              </Button>
            </div>
            {route.subjects.map((subject, subjectIndex) => (
              <div
                className="admissions-qualifying-routes-subject-row"
                key={`${routeIndex}-${subjectIndex}`}
              >
                <OolaFormField label="Subject Master" htmlFor={`qroute-${routeIndex}-subject-${subjectIndex}`}>
                  <select
                    id={`qroute-${routeIndex}-subject-${subjectIndex}`}
                    value={subject.subject_id || ""}
                    onChange={(e) => {
                      const selected = subjects.find(
                        (item) => item.id === Number(e.target.value),
                      );
                      updateSubject(routeIndex, subjectIndex, {
                        subject_id: selected?.id ?? 0,
                        subject_code: selected?.code ?? "",
                        subject_name: selected?.name ?? "",
                      });
                    }}
                  >
                    <option value="">Select subject</option>
                    {subjects.map((item: InstitutionSubjectOption) => (
                      <option key={item.id} value={item.id}>
                        {item.code} · {item.name}
                      </option>
                    ))}
                  </select>
                </OolaFormField>
                <OolaFormField label="Requirement" htmlFor={`qroute-${routeIndex}-requirement-${subjectIndex}`}>
                  <select
                    id={`qroute-${routeIndex}-requirement-${subjectIndex}`}
                    value={subject.requirement_type}
                    onChange={(e) =>
                      updateSubject(routeIndex, subjectIndex, {
                        requirement_type: e.target.value as ("required" | "optional"),
                      })
                    }
                  >
                    <option value="required">Required</option>
                    <option value="optional">Optional</option>
                  </select>
                </OolaFormField>
                <OolaFormField label="Minimum subject percentage (optional)" htmlFor={`qroute-${routeIndex}-subject-min-${subjectIndex}`}>
                  <OolaInput
                    id={`qroute-${routeIndex}-subject-min-${subjectIndex}`}
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={subject.minimum_percentage ?? ""}
                    onChange={(e) =>
                      updateSubject(routeIndex, subjectIndex, {
                        minimum_percentage:
                          e.target.value === ""
                            ? null
                            : Number(e.target.value),
                      })
                    }
                  />
                </OolaFormField>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => removeSubject(routeIndex, subjectIndex)}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>
      ))}

      {routes.length === 0 && (
        <div className="admissions-qualifying-routes-empty">
          <p>
            No qualifying routes configured yet. Add a route to begin.
          </p>
          <Button size="sm" variant="secondary" onClick={addRoute}>
            Add qualifying route
          </Button>
        </div>
      )}
    </div>
  );
}
