export type AttendanceStatus = "present" | "absent" | "late";

export interface AttendanceFaculty {
  id: number;
  name: string;
  email: string;
}

export interface AttendanceSubject {
  id: number;
  code: string;
  name: string;
  subject_type: string;
  credits: number;
}

export interface AttendanceProgramme {
  id: number;
  code: string;
  name: string;
}

export interface TimetableEntry {
  id: number;
  programme_id: number;
  semester: number;
  section: string;
  day_of_week: number; // 1 = Monday ... 6 = Saturday
  period_no: number;
  subject_id: number;
  faculty_user_id: number | null;
  room: string | null;
  status: "active" | "archived";
  subject?: AttendanceSubject | null;
  programme?: AttendanceProgramme | null;
  faculty?: AttendanceFaculty | null;
}

export interface TimetableQuery {
  programme_id?: number;
  semester?: number;
  section?: string;
  mine?: "1";
}

export interface AttendanceSheet {
  id: number;
  institution_id: number;
  timetable_entry_id: number;
  date: string;
  marked_by: number | null;
}

export interface AttendanceRosterRow {
  student_profile_id: number;
  application_number: string | null;
  name: string;
  email: string;
  status: AttendanceStatus | null;
}

export interface OpenSheetResponse {
  sheet: AttendanceSheet;
  entry: TimetableEntry;
  roster: AttendanceRosterRow[];
}

export interface AttendanceSummarySubject {
  subject_id: number;
  attended: number;
  total: number;
  percent: number;
}

export interface AttendanceSummaryRow {
  student: {
    id: number;
    application_number: string | null;
    name: string;
    email: string;
  };
  subjects: AttendanceSummarySubject[];
  total: {
    attended: number;
    total: number;
    percent: number;
  };
}

export interface AttendanceSummaryResponse {
  programme: AttendanceProgramme;
  section: string;
  semester: number | null;
  subjects: AttendanceSubject[];
  rows: AttendanceSummaryRow[];
}