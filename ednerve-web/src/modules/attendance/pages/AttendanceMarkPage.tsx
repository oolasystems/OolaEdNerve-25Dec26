import { OolaButton } from "../../../components";
import { useMemo, useState } from "react";
import { CalendarDays, CheckCheck, ClipboardCheck, Save } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { attendanceService } from "../../../shared/services/attendance-service";

import { useAuth } from "../../../contexts/AuthContext";
import { isInstitutionAdmin, isFacultyLike } from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { academicService } from "../../../shared/services/academic-service";

import { Badge, Button, Spinner } from "../../../shared/ui";
import type { AttendanceStatus } from "@/shared/types/attendance";

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; tone: "success" | "info" | "danger"; short: string }
> = {
  present: { label: "Present", tone: "success", short: "P" },
  late: { label: "Late", tone: "info", short: "L" },
  absent: { label: "Absent", tone: "danger", short: "A" },
};

const dayName = (day: number) =>
  ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day] ??
  String(day);

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const AttendanceMarkPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManage = isInstitutionAdmin(user);
  const isFaculty = isFacultyLike(user);
  const today = useMemo(() => getLocalDate(), []);

  const [programmeId, setProgrammeId] = useState<number | null>(null);
  const [semester, setSemester] = useState(3);
  const [section, setSection] = useState("A");
  const [entryId, setEntryId] = useState<number | null>(null);
  const [date, setDate] = useState(today);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statuses, setStatuses] = useState<Record<number, AttendanceStatus>>({});
  const [roster, setRoster] = useState<
    Array<{
      student_profile_id: number;
      application_number: string | null;
      name: string;
      email: string;
      status: AttendanceStatus | null;
    }>
  >([]);
  const [sheetId, setSheetId] = useState<number | null>(null);

  const programmesQuery = useQuery({
    queryKey: ["academic", "programmes"],
    queryFn: () => academicService.getProgrammes(),
    enabled: canManage,
  });

  const adminSlotsQuery = useQuery({
    queryKey: ["attendance", "slots", programmeId, semester, section],
    queryFn: () =>
      attendanceService.getTimetable({
        programme_id: programmeId ?? undefined,
        semester,
        section,
      }),
    enabled: canManage && programmeId !== null,
  });

  const facultySlotsQuery = useQuery({
    queryKey: ["attendance", "my-slots"],
    queryFn: () => attendanceService.getMyTimetable(),
    enabled: !canManage,
  });

  const slots = useMemo(
    () =>
      canManage
        ? adminSlotsQuery.data?.timetable ?? []
        : facultySlotsQuery.data?.timetable ?? [],
    [canManage, adminSlotsQuery.data, facultySlotsQuery.data]
  );

  const selectedEntry = useMemo(
    () => slots.find((slot) => slot.id === entryId) ?? null,
    [slots, entryId]
  );

  const closeRegister = () => {
    setRegisterOpen(false);
    setSheetId(null);
    setRoster([]);
    setStatuses({});
  };

  const changeEntry = (value: string) => {
    closeRegister();
    setEntryId(value ? Number(value) : null);
  };

  const changeDate = (value: string) => {
    closeRegister();
    setDate(value);
  };

  const openRegister = async () => {
    if (!entryId || !date) return;

    setOpening(true);
    try {
      const data = await attendanceService.openSheet(entryId, date);
      setSheetId(data.sheet.id);
      setRoster(data.roster);
      setStatuses(
        Object.fromEntries(
          data.roster.map((student) => [
            student.student_profile_id,
            student.status ?? "present",
          ])
        ) as Record<number, AttendanceStatus>
      );
      setRegisterOpen(true);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to open the register."));
    } finally {
      setOpening(false);
    }
  };

  const setStudentStatus = (studentId: number, status: AttendanceStatus) => {
    setStatuses((current) => ({ ...current, [studentId]: status }));
  };

  const markAllPresent = () => {
    setStatuses((current) =>
      Object.fromEntries(
        Object.keys(current).map((studentId) => [studentId, "present"])
      ) as Record<number, AttendanceStatus>
    );
  };

  const saveAttendance = async () => {
    if (!sheetId || roster.length === 0 || saving) return;

    setSaving(true);
    try {
      const records = Object.entries(statuses).map(([studentId, status]) => ({
        student_profile_id: Number(studentId),
        status,
      }));
      const result = await attendanceService.saveSheet(sheetId, records);
      toast.success(`Attendance saved (${result.saved} students).`);
      await queryClient.invalidateQueries({
        queryKey: ["attendance", "summary"],
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to save attendance."));
    } finally {
      setSaving(false);
    }
  };

  const presentCount = Object.values(statuses).filter(
    (status) => status === "present"
  ).length;
  const lateCount = Object.values(statuses).filter(
    (status) => status === "late"
  ).length;
  const absentCount = Object.values(statuses).filter(
    (status) => status === "absent"
  ).length;
  const slotsLoading = adminSlotsQuery.isLoading || facultySlotsQuery.isLoading;
  const slotsError = adminSlotsQuery.isError || facultySlotsQuery.isError;

  return (
    <div className="attendance-page">
      <section className="attendance-toolbar" aria-label="Attendance register filters">
        {canManage && (
          <>
            <div className="attendance-filter-field attendance-filter-field-programme">
              <label htmlFor="am-programme" className="attendance-filter-label">
                Programme
              </label>
              <select
                id="am-programme"
                className="filter-select"
                value={programmeId ?? ""}
                onChange={(event) => {
                  setProgrammeId(
                    event.target.value ? Number(event.target.value) : null
                  );
                  setEntryId(null);
                  closeRegister();
                }}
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
              <label htmlFor="am-semester" className="attendance-filter-label">
                Semester
              </label>
              <select
                id="am-semester"
                className="filter-select"
                value={semester}
                onChange={(event) => {
                  setSemester(Number(event.target.value));
                  setEntryId(null);
                  closeRegister();
                }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((number) => (
                  <option key={number} value={number}>
                    {number}
                  </option>
                ))}
              </select>
            </div>

            <div className="attendance-filter-field attendance-filter-field-compact">
              <label htmlFor="am-section" className="attendance-filter-label">
                Section
              </label>
              <select
                id="am-section"
                className="filter-select"
                value={section}
                onChange={(event) => {
                  setSection(event.target.value);
                  setEntryId(null);
                  closeRegister();
                }}
              >
                {["A", "B", "C"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="attendance-filter-field attendance-filter-field-slot">
          <label htmlFor="am-slot" className="attendance-filter-label">
            {canManage ? "Class slot" : "My assigned slot"}
          </label>
          <select
            id="am-slot"
            className="filter-select"
            value={entryId ?? ""}
            onChange={(event) => changeEntry(event.target.value)}
            aria-label="Class slot to mark attendance"
            disabled={slotsLoading || (canManage && programmeId === null)}
          >
            <option value="">
              {canManage
                ? programmeId === null
                  ? "Select a programme first"
                  : "Select class slot..."
                : slotsLoading
                  ? "Loading assigned slots..."
                  : slots.length === 0
                    ? "No slots assigned to you"
                    : "Select class slot..."}
            </option>
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {dayName(slot.day_of_week)} · P{slot.period_no} ·{" "}
                {slot.subject?.code ?? "Subject"} — {slot.subject?.name ?? ""}
                {slot.room ? ` (${slot.room})` : ""} · Sem {slot.semester} ·{" "}
                {slot.section}
              </option>
            ))}
          </select>
        </div>

        <div className="attendance-filter-field attendance-filter-field-date">
          <label htmlFor="am-date" className="attendance-filter-label">
            Attendance date
          </label>
          <input
            id="am-date"
            type="date"
            className="filter-select"
            max={today}
            value={date}
            onChange={(event) => changeDate(event.target.value)}
          />
        </div>

        <div className="attendance-filter-action">
          <Button
            onClick={() => void openRegister()}
            disabled={!entryId || !date || opening || slotsLoading}
          >
            <ClipboardCheck size={16} />
            {opening ? "Opening..." : "Open register"}
          </Button>
        </div>
      </section>

      {canManage && programmesQuery.isError && (
        <div className="attendance-alert" role="alert">
          Unable to load programmes. Please refresh the page and try again.
        </div>
      )}

      {slotsError && (
        <div className="attendance-alert" role="alert">
          Unable to load timetable slots. Please refresh or try again later.
        </div>
      )}

      {slotsLoading && (
        <div className="attendance-state">
          <Spinner size={22} />
          <span>Loading class slots...</span>
        </div>
      )}

      {!registerOpen && !slotsLoading && !slotsError && (
        <div className="attendance-empty-state">
          <div className="attendance-empty-icon">
            <CalendarDays size={22} />
          </div>
          <strong>
            {isFaculty && !canManage
              ? "Open a class register"
              : "Select a class to begin"}
          </strong>
          <p>
            {isFaculty && !canManage
              ? "Choose one of your assigned timetable slots and a date to record attendance."
              : "Choose a programme, semester, section, class slot and date to open the attendance register."}
          </p>
        </div>
      )}

      {registerOpen && selectedEntry && (
        <section className="institution-admin-panel attendance-register-panel">
          <div className="attendance-register-header">
            <div className="attendance-register-heading">
              <h3 className="attendance-register-title">
                {selectedEntry.subject?.name ?? "Class attendance"}
              </h3>
              <p className="attendance-register-subtitle">
                <span>{selectedEntry.subject?.code ?? "—"}</span>
                <span>{dayName(selectedEntry.day_of_week)} · Period {selectedEntry.period_no}</span>
                <span>{date}</span>
                <span>Section {selectedEntry.section}</span>
                {selectedEntry.room && <span>Room {selectedEntry.room}</span>}
              </p>
              <p className="attendance-register-count">
                {roster.length} student{roster.length === 1 ? "" : "s"} in class register
              </p>
            </div>

            <div className="attendance-register-actions">
              <Badge tone="success">{presentCount} Present</Badge>
              <Badge tone="info">{lateCount} Late</Badge>
              <Badge tone="danger">{absentCount} Absent</Badge>
              <Button
                variant="secondary"
                onClick={markAllPresent}
                disabled={roster.length === 0 || saving}
                title="Mark all students present"
              >
                <CheckCheck size={15} />
                All present
              </Button>
              <Button onClick={() => void saveAttendance()} disabled={saving || roster.length === 0}>
                <Save size={15} />
                {saving ? "Saving..." : "Save attendance"}
              </Button>
            </div>
          </div>

          {roster.length === 0 ? (
            <div className="attendance-empty-state attendance-empty-state-compact">
              <strong>No students found</strong>
              <p>There are no students enrolled in this programme, semester and section.</p>
            </div>
          ) : (
            <div className="attendance-table-scroll">
              <table className="attendance-record-table">
                <thead>
                  <tr>
                    <th scope="col" className="attendance-table-heading">
                      Student
                    </th>
                    <th scope="col" className="attendance-table-heading">
                      Application number
                    </th>
                    <th scope="col" className="attendance-table-heading attendance-cell-centered">
                      Attendance status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((student, index) => {
                    const status =
                      statuses[student.student_profile_id] ?? "present";
                    return (
                      <tr key={student.student_profile_id}>
                        <td className="attendance-table-cell">
                          <div className="attendance-student-cell">
                            <span className="attendance-row-number">
                              {index + 1}
                            </span>
                            <div>
                              <strong>{student.name}</strong>
                              <span className="attendance-secondary-text">
                                {student.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="attendance-table-cell">
                          <span className="attendance-mono">
                            {student.application_number ?? "—"}
                          </span>
                        </td>
                        <td className="attendance-table-cell attendance-cell-centered">
                          <div
                            className="attendance-segment"
                            role="group"
                            aria-label={`Attendance status for ${student.name}`}
                          >
                            {(
                              ["present", "late", "absent"] as AttendanceStatus[]
                            ).map((value) => (
                              <OolaButton
                                key={value}
                                type="button"
                                className={`attendance-segment-btn attendance-segment-${value}${
                                  status === value
                                    ? " attendance-segment-active"
                                    : ""
                                }`}
                                onClick={() =>
                                  setStudentStatus(
                                    student.student_profile_id,
                                    value
                                  )
                                }
                                aria-label={STATUS_META[value].label}
                                aria-pressed={status === value}
                                title={STATUS_META[value].label}
                                disabled={saving}
                              >
                                <span className="attendance-segment-short">
                                  {STATUS_META[value].short}
                                </span>
                                <span className="attendance-segment-label">
                                  {STATUS_META[value].label}
                                </span>
                              </OolaButton>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="attendance-table-note">
            Present and Late count as attended. Review the status totals before saving.
          </p>
        </section>
      )}
    </div>
  );
};

export default AttendanceMarkPage;
