export interface ExamSession {
  id: number;
  code: string;
  label: string;
  start_time: string;
  end_time: string;
  sort_order: number;
  active: boolean;
}

export interface ExamRoom {
  id: number;
  centre_id: number;
  code: string;
  name: string;
  room_type: "theory" | "lab" | "viva" | "server_room";
  capacity: number;
  active: boolean;
}

export interface ExamCentre {
  id: number;
  code: string;
  name: string;
  address: string | null;
  capacity: number;
  active: boolean;
  rooms?: ExamRoom[];
}

export interface ExamKind {
  id: number;
  code: string;
  label: string;
  max_attempts: number | null;
  active: boolean;
}

export interface GradingBand {
  min: number;
  grade: string;
  points: number;
}

export interface PassCriteria {
  overall_min_pct: number;
  external_min_pct: number;
  condonation_pct: number;
  max_backlogs: number | null;
}

export interface Ordinance {
  id: number;
  code: string;
  name: string;
  description: string | null;
  grading_bands: GradingBand[];
  pass_criteria: PassCriteria;
  attendance_threshold: number | string;
  is_default: boolean;
  status: string;
}

export interface SchemeComponent {
  id?: number;
  name: string;
  kind: "continuous" | "external" | "practical" | "viva" | "project";
  max_marks: number | string;
  weightage: number | string | null;
  is_external: boolean;
  min_percent: number | string | null;
  position?: number;
}

export interface AssessmentScheme {
  id: number;
  code: string;
  name: string;
  scope: "subject" | "programme";
  subject_id: number | null;
  programme_id: number | null;
  description: string | null;
  status: string;
  components: SchemeComponent[];
}

export interface Conflict {
  type: string;
  message: string;
}

export interface EligibilityRow {
  id: number;
  exam_subject_id: number;
  student_profile_id: number;
  application_number: string | null;
  student_name: string | null;
  status: "eligible" | "short" | "overridden";
  attendance_pct: string | null;
  reason: string | null;
}
