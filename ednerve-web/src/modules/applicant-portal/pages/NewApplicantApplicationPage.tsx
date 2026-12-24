import { OolaAlert } from "../../../components";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Circle, FilePlus2, Search } from "lucide-react";
import { applicantApi, type AdmissionIntakeOption } from "../../../shared/services/applicant-portal-service";
import { getApplicantApiError } from "../api-error";
import { Button, Card, LoadingState } from "../../../shared/ui";

const PAGE_SIZE = 10;

export default function NewApplicantApplicationPage() {
  const [intakes, setIntakes] = useState<AdmissionIntakeOption[]>([]);
  const [selectedIntakeId, setSelectedIntakeId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [facultyId, setFacultyId] = useState("all");
  const [departmentId, setDepartmentId] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const selectedIntake = useMemo(
    () => intakes.find((intake) => intake.id === selectedIntakeId) ?? null,
    [intakes, selectedIntakeId],
  );

  useEffect(() => {
    let active = true;
    applicantApi.intakes()
      .then((data) => { if (active) setIntakes(data); })
      .catch((requestError) => {
        if (active) setError(getApplicantApiError(requestError, "Unable to load open programmes and intakes."));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const faculties = useMemo(() => {
    const values = new Map<number, { id: number; name: string; code: string }>();
    intakes.forEach(({ programme }) => {
      if (programme?.faculty) values.set(programme.faculty.id, programme.faculty);
    });
    return [...values.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [intakes]);

  const departments = useMemo(() => {
    const values = new Map<number, { id: number; name: string; code: string }>();
    intakes.forEach(({ programme }) => {
      if (programme?.academic_unit &&
        (facultyId === "all" || String(programme.faculty?.id ?? "") === facultyId)) {
        values.set(programme.academic_unit.id, programme.academic_unit);
      }
    });
    return [...values.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [intakes, facultyId]);

  const filteredIntakes = useMemo(() => {
    const term = search.trim().toLowerCase();
    return intakes.filter((intake) => {
      const programme = intake.programme;
      if (!programme) return false;
      const matchesSearch = !term ||
        [programme.name, programme.code, intake.name, intake.academic_session ?? ""]
          .some((value) => value.toLowerCase().includes(term));
      const matchesFaculty = facultyId === "all" || String(programme.faculty?.id ?? "") === facultyId;
      const matchesDepartment = departmentId === "all" || String(programme.academic_unit?.id ?? "") === departmentId;
      return matchesSearch && matchesFaculty && matchesDepartment;
    });
  }, [intakes, search, facultyId, departmentId]);

  const pageCount = Math.max(1, Math.ceil(filteredIntakes.length / PAGE_SIZE));
  const visibleIntakes = filteredIntakes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const startApplication = async () => {
    if (!selectedIntake) return;
    setCreating(true);
    setError("");
    try {
      const application = await applicantApi.createApplication(selectedIntake.id);
      navigate(`/applicant/applications/${application.id}`, { state: { startAt: "documents" } });
    } catch (requestError) {
      setError(getApplicantApiError(requestError, "Unable to start the application. Please try again."));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="applicant-page applicant-new-application">
      <Card className="applicant-programme-intro">
        <span className="public-portal-eyebrow">Before you begin</span>
        <h1 className="public-portal-title">Select your programme and admission intake</h1>
        <p className="public-portal-subtitle">Find and select the programme and admission intake for which you wish to apply.</p>
      </Card>

      {error && <OolaAlert role="alert" variant="error">{error}</OolaAlert>}

      {loading ? <LoadingState message="Loading available programmes and intakes..." /> :
        intakes.length === 0 ? (
          <Card><h2>No open intakes</h2><p>There are currently no open admission intakes with seats available. Please contact the admissions office for assistance.</p></Card>
        ) : (
          <Card className="applicant-programme-browser">
            <div className="applicant-programme-filters">
              <label className="applicant-programme-search">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Search programmes by name or code"
                  aria-label="Search programmes"
                />
              </label>
              <select
                value={facultyId}
                onChange={(event) => {
                  setFacultyId(event.target.value);
                  setDepartmentId("all");
                  setPage(1);
                }}
                aria-label="Filter by faculty"
              >
                <option value="all">All faculties</option>
                {faculties.map((faculty) => (
                  <option key={faculty.id} value={faculty.id}>{faculty.name}</option>
                ))}
              </select>
              <select
                value={departmentId}
                onChange={(event) => { setDepartmentId(event.target.value); setPage(1); }}
                aria-label="Filter by department"
              >
                <option value="all">All departments</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>{department.name}</option>
                ))}
              </select>
            </div>

            <div className="applicant-programme-list-heading">
              <strong>Available programmes</strong>
              <span>{filteredIntakes.length} {filteredIntakes.length === 1 ? "option" : "options"}</span>
            </div>

            {visibleIntakes.length === 0 ? <p className="applicant-programme-empty">No programmes match your search or filters.</p> :
              <div className="applicant-programme-options">
                {visibleIntakes.map((intake) => {
                  const isSelected = selectedIntakeId === intake.id;
                  return (
                    <button
                      type="button"
                      key={intake.id}
                      className={`applicant-programme-option${isSelected ? " selected" : ""}`}
                      onClick={() => setSelectedIntakeId(intake.id)}
                      aria-pressed={isSelected}
                    >
                      <span className="applicant-programme-option-content">
                        <span className="applicant-programme-option-heading">
                          <strong>{intake.programme?.name || "Programme"}</strong>
                          <small>{intake.seats_remaining} seats available</small>
                        </span>
                        <span className="applicant-programme-option-details">
                          <span className="applicant-programme-option-description">
                            {[intake.programme?.code, intake.programme?.level, intake.programme?.academic_unit?.name, intake.academic_session]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          <span className="applicant-programme-option-fee">
                            Fee: {intake.application_fee ? `₹${intake.application_fee}` : "No fee"}
                            {intake.close_date ? ` · Apply by ${intake.close_date}` : ""}
                          </span>
                        </span>
                      </span>
                      <span className="applicant-programme-option-select" aria-hidden="true">
                        {isSelected ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            }

            {pageCount > 1 && (
              <div className="applicant-programme-pagination">
                <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredIntakes.length)} of {filteredIntakes.length}</span>
                <div>
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
                  <span>Page {page} of {pageCount}</span>
                  <Button variant="secondary" size="sm" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>Next</Button>
                </div>
              </div>
            )}
          </Card>
        )}

      {selectedIntake && (
        <Card className="applicant-selected-intake applicant-selected-intake-compact">
          <div>
            <span className="public-portal-eyebrow">Selected programme</span>
            <strong>{selectedIntake.programme?.name}</strong>
            <p>
              {[selectedIntake.programme?.code, selectedIntake.programme?.level, selectedIntake.programme?.academic_unit?.name, selectedIntake.academic_session]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <small>
              {selectedIntake.seats_remaining} seats available · Fee: {selectedIntake.application_fee ? `₹${selectedIntake.application_fee}` : "No fee configured"}
              {selectedIntake.close_date ? ` · Apply by ${selectedIntake.close_date}` : ""}
            </small>
          </div>
          <Button icon={FilePlus2} loading={creating} disabled={creating} onClick={startApplication}>Create draft and continue</Button>
        </Card>
      )}
    </div>
  );
}
