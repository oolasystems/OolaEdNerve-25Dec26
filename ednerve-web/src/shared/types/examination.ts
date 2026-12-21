export type ExamStatus = "scheduled" | "completed" | "published";
export type ExamKind = "class_test" | "mid_sem" | "end_sem" | "supplementary";

export interface Exam {
  id: number;
  title: string;
  kind: ExamKind;
  academic_session_id: number | null;
  programme_id: number;
  semester: number;
  section: string;
  instructions?: string | null;
  status: ExamStatus;
  published_at?: string | null;
  programme?: { id: number; code: string; name: string } | null;
  academic_session?: { id: number; code: string; name: string } | null;
  subjects_count?: number;
  published_by?: number | null;
}

export interface ExamComponent {
  id: number;
  name: string;
  max_marks: number;
  position: number;
}

export interface ExamSubjectEntry {
  id: number;
  subject_id: number;
  subject?: {
    id: number;
    code: string;
    name: string;
    credits?: number;
    subject_type?: string;
  } | null;
  exam_date: string;
  exam_session_id?: number | null;
  exam_room_id?: number | null;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  eligibility_threshold?: string | number | null;
  instructions?: string | null;
  pass_percent: number;
  total_max: number;
  components: ExamComponent[];
}

export interface ExamInvigilation {
  id: number;
  exam_subject_id: number;
  subject_code: string | null;
  duty: "invigilator" | "chief";
  user: { id: number; name: string; email: string } | null;
}

export interface ExamDetailResponse {
  exam: Exam;
  subjects: ExamSubjectEntry[];
  invigilations: ExamInvigilation[];
  results_published: boolean;
  marks_state: { components: number; students_with_marks: number; total_students: number };
}

export interface ExamMarkComponentState {
  [componentId: string]: { status: "present" | "absent"; marks_obtained: string | null } | null;
}

export interface ExamRosterRow {
  student_profile_id: number;
  application_number: string | null;
  name: string;
  email: string;
  marks: ExamMarkComponentState;
}

export interface MarksGridResponse {
  subject_entry: ExamSubjectEntry;
  students: ExamRosterRow[];
}

export interface ResultSubject {
  subject_id: number;
  code: string;
  name: string;
  obtained: number;
  max: number;
  percent: number;
  grade: string;
  pass: boolean;
  pass_percent: number;
}

export interface ResultRow {
  student: { id: number; application_number: string | null; name: string; email: string };
  subjects: ResultSubject[];
  total: { obtained: number; max: number; percent: number; grade: string; status: "pass" | "fail" };
}

export interface ResultsResponse {
  exam: Exam;
  published: boolean;
  results: ResultRow[];
}

export interface RevaluationRequest {
  id: number;
  exam_id: number;
  student_profile_id: number;
  subject_id: number;
  reason: string;
  fee_amount: string | null;
  status: "requested" | "in_review" | "completed" | "rejected";
  exam?: { id: number; title: string; kind: ExamKind; status: string } | null;
  subject?: { id: number; code: string; name: string } | null;
  student_profile?: { id: number; application_number: string | null; user_id: number; user?: { name: string; email: string } | null } | null;
  requestedBy?: { id: number; name: string } | null;
  handledBy?: { id: number; name: string } | null;
  created_at: string;
}

export interface HallTicketResponse {
  institution: { name: string; code: string };
  exam: Exam;
  student: {
    id: number;
    application_number: string | null;
    user?: { id: number; name: string; email: string } | null;
    programme?: { id: number; code: string; name: string } | null;
    academic_session?: { id: number; code: string; name: string } | null;
  };
  subjects: Array<{
    code: string;
    name: string;
    date: string;
    start_time: string | null;
    end_time: string | null;
    venue: string | null;
  }>;
  hall_ticket_number: string;
}

export interface InvigilationDuty {
  id: number;
  exam_subject_id: number;
  duty: "invigilator" | "chief";
  exam_subject?: {
    exam?: { id: number; title: string; kind: ExamKind; section: string } | null;
    subject?: { id: number; code: string; name: string } | null;
  } | null;
}
