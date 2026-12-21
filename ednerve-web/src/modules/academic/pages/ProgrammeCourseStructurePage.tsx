import "../academic.css";
import { ArrowLeft, Printer, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { academicService } from "../../../shared/services/academic-service";
import type { CurriculumEntryType, ProgrammeSubject } from "../../../shared/types/academic";
import { useAuth } from "../../../contexts/AuthContext";
import { Alert, Button, Spinner } from "../../../shared/ui";

const EMPTY_LIST: ProgrammeSubject[] = [];

const numberValue = (value: number | string | null | undefined) =>
  Number(value ?? 0);
const displayNumber = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number) ? String(number) : "—";
};

const sum = (
  rows: ProgrammeSubject[],
  selector: (row: ProgrammeSubject) => number | string | null | undefined,
) => rows.reduce((total, row) => total + numberValue(selector(row)), 0);

const ProgrammeCourseStructurePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { programmeId } = useParams<{ programmeId: string }>();
  const id = Number(programmeId);
  const [entryType, setEntryType] = useState<CurriculumEntryType>("regular");
  const [curriculumCode, setCurriculumCode] = useState("DEFAULT");

  useEffect(() => {
    document.body.classList.add("course-structure-printing");
    return () => document.body.classList.remove("course-structure-printing");
  }, []);

  const curriculumQuery = useQuery({
    queryKey: [
      "academic",
      "programme-course-structure",
      id,
      entryType,
      curriculumCode,
    ],
    queryFn: () =>
      academicService.getProgrammeSubjects(id, {
        entry_type: entryType,
        curriculum_code: curriculumCode.trim() || "DEFAULT",
      }),
    enabled: Number.isInteger(id) && id > 0,
  });

  const programme = curriculumQuery.data?.programme;
  const rows = useMemo(
    () =>
      (curriculumQuery.data?.subjects ?? EMPTY_LIST)
        .filter((row) => row.status === "active" && row.subject !== null)
        .slice()
        .sort(
          (a, b) =>
            a.semester - b.semester || a.position - b.position || a.id - b.id,
        ),
    [curriculumQuery.data?.subjects],
  );

  const semesters = useMemo(() => {
    const grouped = new Map<number, ProgrammeSubject[]>();
    rows.forEach((row) => {
      const semesterRows = grouped.get(row.semester) ?? [];
      semesterRows.push(row);
      grouped.set(row.semester, semesterRows);
    });
    return Array.from(grouped.entries()).sort(([a], [b]) => a - b);
  }, [rows]);

  const handlePrint = () => window.print();

  if (curriculumQuery.isLoading) {
    return (
      <div className="dashboard-state">
        <Spinner size={20} />
        <p>Preparing programme course structure...</p>
      </div>
    );
  }

  if (curriculumQuery.isError || !curriculumQuery.data || !programme) {
    return (
      <div className="dashboard-state">
        <Alert tone="error">
          Unable to load this programme curriculum. Please try again.
        </Alert>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void curriculumQuery.refetch()}
        >
          <RefreshCw size={15} />
          Retry
        </Button>
        <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
          Back
        </Button>
      </div>
    );
  }

  return (
    <div className="course-structure-page">
      <div className="institution-directory-toolbar course-structure-toolbar">
        <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          Back
        </Button>
        <div className="course-structure-filter-group">
          <label htmlFor="course-structure-entry">Entry pattern</label>
          <select
            id="course-structure-entry"
            className="filter-select"
            value={entryType}
            onChange={(event) =>
              setEntryType(event.target.value as CurriculumEntryType)
            }
          >
            <option value="regular">Regular Entry</option>
            <option value="lateral_entry">Lateral Entry</option>
          </select>
        </div>
        <div className="course-structure-filter-group">
          <label htmlFor="course-structure-code">Curriculum code</label>
          <input
            id="course-structure-code"
            className="filter-select"
            value={curriculumCode}
            onChange={(event) => setCurriculumCode(event.target.value)}
            placeholder="DEFAULT"
          />
        </div>
        <Button
          type="button"
          onClick={handlePrint}
          disabled={rows.length === 0}
        >
          <Printer size={16} />
          Print / Save as PDF
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="institution-admin-panel academic-programme-empty-panel">
          <p className="academic-programme-empty-copy">
            No active subjects are mapped to {programme.code} for{" "}
            {entryType === "regular" ? "Regular Entry" : "Lateral Entry"}{" "}
            curriculum “{curriculumCode}”. Manage the programme mappings to
            build this course structure.
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              navigate(`/institution/academic/programmes/${id}/subjects`)
            }
          >
            Manage Programme Subjects
          </Button>
        </div>
      ) : (
        <main className="course-structure-print-root">
          <header className="course-structure-document-header">
            <div className="course-structure-institution">
              {user?.institution?.name ?? "Institution"}
            </div>
            <div className="course-structure-document-title">
              PROGRAMME COURSE STRUCTURE
            </div>
            <div className="course-structure-programme-name">
              {programme.name}
            </div>
            <div className="course-structure-programme-meta">
              <span>
                Programme Code: <strong>{programme.code}</strong>
              </span>
              <span>
                Level: <strong>{programme.level}</strong>
              </span>
              <span>
                Duration:{" "}
                <strong>{programme.duration_semesters} Semesters</strong>
              </span>
            </div>
            <div className="course-structure-curriculum-meta">
              <span>
                Entry Pattern:{" "}
                <strong>
                  {entryType === "regular"
                    ? "Regular Entry"
                    : "Lateral Entry (Direct Second Year)"}
                </strong>
              </span>
              <span>
                Curriculum Code:{" "}
                <strong>{curriculumCode.trim() || "DEFAULT"}</strong>
              </span>
            </div>
          </header>

          {semesters.map(([semester, semesterRows]) => (
            <section className="course-structure-semester" key={semester}>
              <h2>Semester {semester}</h2>
              <table className="course-structure-table">
                <thead>
                  <tr>
                    <th className="course-structure-course-type">
                      Course Type
                    </th>
                    <th className="course-structure-course-code">
                      Course Code
                    </th>
                    <th className="course-structure-course-name">
                      Course Name
                    </th>
                    <th>L</th>
                    <th>T</th>
                    <th>P</th>
                    <th>EL</th>
                    <th>TH</th>
                    <th>PR</th>
                    <th>OR</th>
                    <th>Credits</th>
                    <th>
                      Duration
                      <br />
                      (Weeks)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {semesterRows.map((row) => {
                    const subject = row.subject;
                    const category = subject?.subject_category?.code;
                    return (
                      <tr key={row.id}>
                        <td>
                          {category || row.requirement_type.toUpperCase()}
                          <small>{row.requirement_type.toUpperCase()}</small>
                        </td>
                        <td className="course-structure-code-cell">
                          {subject?.code ?? "—"}
                        </td>
                        <td>{subject?.name ?? "—"}</td>
                        <td>{displayNumber(row.lecture_hours)}</td>
                        <td>{displayNumber(row.tutorial_hours)}</td>
                        <td>{displayNumber(row.practical_hours)}</td>
                        <td>{displayNumber(row.experiential_hours)}</td>
                        <td>{displayNumber(row.theory_marks)}</td>
                        <td>{displayNumber(row.practical_marks)}</td>
                        <td>{displayNumber(row.oral_marks)}</td>
                        <td>
                          {displayNumber(
                            row.credit_override ?? subject?.credits,
                          )}
                        </td>
                        <td>{displayNumber(row.duration_weeks)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan={3}>Semester Total</th>
                    <th>{sum(semesterRows, (row) => row.lecture_hours)}</th>
                    <th>{sum(semesterRows, (row) => row.tutorial_hours)}</th>
                    <th>{sum(semesterRows, (row) => row.practical_hours)}</th>
                    <th>
                      {sum(semesterRows, (row) => row.experiential_hours)}
                    </th>
                    <th>{sum(semesterRows, (row) => row.theory_marks)}</th>
                    <th>{sum(semesterRows, (row) => row.practical_marks)}</th>
                    <th>{sum(semesterRows, (row) => row.oral_marks)}</th>
                    <th>
                      {sum(
                        semesterRows,
                        (row) => row.credit_override ?? row.subject?.credits,
                      ).toFixed(1)}
                    </th>
                    <th>—</th>
                  </tr>
                </tfoot>
              </table>
            </section>
          ))}

          <section className="course-structure-summary">
            <strong>Programme Curriculum Summary</strong>
            <span>Total Courses: {rows.length}</span>
            <span>
              Total Credits:{" "}
              {sum(
                rows,
                (row) => row.credit_override ?? row.subject?.credits,
              ).toFixed(1)}
            </span>
          </section>
          <footer className="course-structure-legend">
            <strong>Abbreviations:</strong> L – Lecture; T – Tutorial; P –
            Practical; EL – Experiential Learning; TH – Theory Marks; PR –
            Practical Marks; OR – Oral Marks.
            <br />
            Course type abbreviations are displayed as configured in the
            institution’s Subject Categories master.
          </footer>
        </main>
      )}
    </div>
  );
};

export default ProgrammeCourseStructurePage;
