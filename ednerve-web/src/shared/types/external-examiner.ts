export type ExternalExaminerProfile = {
  id: number;
  institution_id: number;
  user_id: number | null;
  name: string;
  email: string;
  phone: string | null;
  designation: string | null;
  organisation: string | null;
  department: string | null;
  expertise: string | null;
  qualification: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  verified_at: string | null;
  verification_note: string | null;
};

export type ExternalExaminerProfileInput = Pick<ExternalExaminerProfile,
  "name" | "phone" | "designation" | "organisation" | "department" |
  "expertise" | "qualification" | "city" | "state" | "country"
>;

export type Examiner = {
  id: number;
  examiner_type: "internal" | "external";
  name: string;
  email: string;
  phone?: string | null;
  designation?: string | null;
  organisation?: string | null;
  department?: string | null;
  expertise?: string | null;
  qualification?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  is_active: boolean;
  assignments_count?: number;
  external_person?: { id: number; user_id: number | null; verified_at: string | null; verification_note: string | null } | null;
};

export type ExaminerAssignment = {
  id: number;
  examiner_id: number;
  examiner?: Examiner;
  assessment_type: string;
  title: string;
  programme?: string | null;
  department?: string | null;
  scheduled_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  venue?: string | null;
  candidate_count: number;
  status: string;
  response_note?: string | null;
  proposed_date?: string | null;
  proposed_start_time?: string | null;
  proposed_end_time?: string | null;
  honorarium: string | number;
  ta_amount: string | number;
  da_amount: string | number;
  other_expenses: string | number;
  claim_status: string;
};

export type ExternalExaminerData = {
  examiners: Examiner[];
  assignments: ExaminerAssignment[];
};

export type ExaminerProfileInput = {
  name: string;
  email: string;
  phone: string;
  designation: string;
  organisation: string;
  department: string;
  qualification: string;
  expertise: string;
  city: string;
  state: string;
  country: string;
};
