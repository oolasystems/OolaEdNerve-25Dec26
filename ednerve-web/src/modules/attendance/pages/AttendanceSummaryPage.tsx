import "../attendance.css";
import { useState } from "react";
import { ChartBar, Info, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { attendanceService } from "../../../shared/services/attendance-service";
import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin, isFacultyLike } from "../../../shared/lib/rbac";
import { academicService } from "../../../shared/services/academic-service";
import { Spinner } from "../../../shared/ui";

const AttendanceSummaryPage = () => {
  const { user } = useAuth();
  const canManage = isInstitutionAdmin(user);
  const isFaculty = isFacultyLike(user);

  const [programmeId, setProgrammeId] = useState<number | null>(null);
  const [semester, setSemester] = useState<number | undefined>(3);
  const [section, setSection] = useState("A");

  const programmesQuery = useQuery({
    queryKey: ["academic", "programmes"],
    queryFn: () => academicService.getProgrammes(),
  });

  const summaryQuery = useQuery({
    queryKey: ["attendance", "summary", programmeId, semester, section],
    queryFn: () =>
      attendanceService.getSummary({
        programme_id: programmeId!,
        semester,
        section,
      }),
    enabled: programmeId !== null,
  });

  const summary = summaryQuery.data;
  const rows = summary?.rows ?? [];
  const subjects = summary?.subjects ?? [];

  return (
    <div className="attendance-page">
      <section className="attendance-toolbar attendance-summary-toolbar" aria-label="Attendance summary filters">
        <div className="attendance-filter-field attendance-filter-field-programme">
          <label htmlFor="sum-programme" className="attendance-filter-label">
            Programme
          </label>
          <select
            id="sum-programme"
            className="filter-select"
            value={programmeId ?? ""}
            onChange={(event) =>
              setProgrammeId(
                event.target.value ? Number(event.target.value) : null
              )
            }
          >
            <option value="">Select programme...</option>
            {(programmesQuery.data?.programmes ?? []).map((programme) => (
              <option key={programme.id} value={programme.id}>
                {programme.code} — {programme.name}
              </option>
            ))}
          </select>
        </div>

        <div className="attendance-filter-field attendance-filter-field-compact">
          <label htmlFor="sum-semester" className="attendance-filter-label">
            Semester
          </label>
          <select
            id="sum-semester"
            className="filter-select"
            value={semester ?? ""}
            onChange={(event) =>
              setSemester(
                event.target.value === ""
                  ? undefined
                  : Number(event.target.value)
              )
            }
          >
            <option value="">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
              <option key={number} value={number}>
                {number}
              </option>
            ))}
          </select>
        </div>

        <div className="attendance-filter-field attendance-filter-field-compact">
          <label htmlFor="sum-section" className="attendance-filter-label">
            Section
          </label>
          <select
            id="sum-section"
            className="filter-select"
            value={section}
            onChange={(event) => setSection(event.target.value)}
          >
            {["A", "B", "C"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </section>

      {isFaculty && !canManage && (
        <div className="attendance-faculty-note">
          <Info size={15} aria-hidden="true" />
          <span>You are viewing attendance summaries for your assigned subjects only.</span>
        </div>
      )}

      {programmesQuery.isLoading && (
        <div className="attendance-state">
          <Spinner size={22} />
          <span>Loading programmes...</span>
        </div>
      )}

      {programmesQuery.isError && (
        <div className="attendance-alert" role="alert">
          Unable to load programmes. Please refresh the page and try again.
        </div>
      )}

      {programmeId === null && !programmesQuery.isLoading && !programmesQuery.isError && (
        <div className="attendance-empty-state">
          <div className="attendance-empty-icon">
            <ChartBar size={22} />
          </div>
          <strong>Select a programme</strong>
          <p>Choose a programme to view student attendance percentages by subject.</p>
        </div>
      )}

      {programmeId !== null && summaryQuery.isLoading && (
        <div className="attendance-state">
          <Spinner size={22} />
          <span>Loading attendance summary...</span>
        </div>
      )}

      {programmeId !== null && summaryQuery.isError && (
        <div className="attendance-alert" role="alert">
          Unable to load the attendance summary. Please check your filters and try again.
        </div>
      )}

      {summary && (
        <section className="institution-admin-panel attendance-summary-panel">
          <div className="attendance-summary-heading">
            <div>
              <h3>
                <ChartBar size={18} aria-hidden="true" />
                Attendance summary
              </h3>
              <p>
                {summary.programme.code} · {summary.programme.name}
                <span className="attendance-summary-separator">|</span>
                {semester === undefined ? "All semesters" : `Semester ${semester}`}
                <span className="attendance-summary-separator">|</span>
                Section {summary.section}
              </p>
            </div>
            <div className="attendance-summary-student-count">
              <Users size={16} aria-hidden="true" />
              {rows.length} student{rows.length === 1 ? "" : "s"}
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="attendance-empty-state attendance-empty-state-compact">
              <strong>No attendance records found</strong>
              <p>
                Attendance will appear here after a class register has been marked and saved for this selection.
              </p>
            </div>
          ) : (
            <div className="attendance-table-scroll">
              <table className="attendance-summary-table">
                <thead>
                  <tr>
                    <th scope="col" className="attendance-table-heading attendance-summary-student-heading">
                      Student
                    </th>
                    {subjects.map((subject) => (
                      <th
                        key={subject.id}
                        scope="col"
                        className="attendance-table-heading attendance-cell-centered"
                        title={subject.name}
                      >
                        {subject.code}
                      </th>
                    ))}
                    <th scope="col" className="attendance-table-heading attendance-cell-centered">
                      Overall
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const subjectStats = new Map(
                      row.subjects.map((stat) => [stat.subject_id, stat])
                    );
                    return (
                      <tr key={row.student.id}>
                        <td className="attendance-table-cell">
                          <div className="attendance-student-cell">
                            <span className="attendance-row-number">{index + 1}</span>
                            <div>
                              <strong>{row.student.name}</strong>
                              <span className="attendance-secondary-text">
                                {row.student.application_number ?? row.student.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        {subjects.map((subject) => {
                          const stat = subjectStats.get(subject.id);
                          return (
                            <td
                              key={subject.id}
                              className="attendance-table-cell attendance-cell-centered"
                            >
                              {stat ? (
                                <span
                                  className={`attendance-percent-pill ${getPercentageTone(stat.percent)}`}
                                  title={`${stat.attended} of ${stat.total} classes attended`}
                                >
                                  {stat.percent}%
                                </span>
                              ) : (
                                <span className="attendance-muted-dash" aria-label="No data">
                                  —
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td className="attendance-table-cell attendance-cell-centered">
                          <span
                            className={`attendance-percent-pill ${getPercentageTone(row.total.percent)} attendance-percent-overall`}
                            title={`${row.total.attended} of ${row.total.total} classes attended`}
                          >
                            {row.total.percent}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="attendance-table-note">
                Present and Late count as attended. Percentages are calculated from classes marked so far.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

const getPercentageTone = (percentage: number) => {
  if (percentage >= 75) return "attendance-percent-high";
  if (percentage >= 50) return "attendance-percent-medium";
  return "attendance-percent-low";
};

export default AttendanceSummaryPage;
