export type VisitingFacultyCategory = {
  id: number;
  institution_id: number;
  category_code: string;
  name: string;
  description?: string | null;
  base_honorarium_rate: number | null;
  ta_rate: number | null;
  da_rate: number | null;
  other_expense_rate: number | null;
  max_hours_per_week: number | null;
  max_hours_per_semester: number | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
};

export type VisitingFacultyCategoryInput = Omit<VisitingFacultyCategory, 'id' | 'institution_id' | 'created_at' | 'updated_at'>;

export type VisitingFacultyAppointment = {
  id: number;
  institution_id: number;
  external_person_id: number;
  visiting_faculty_category_id: number;
  academic_unit_id: number | null;
  nominated_by: number | null;
  approved_by: number | null;
  appointment_type: string | null;
  department: string;
  designation: string;
  start_date: string | null;
  end_date: string | null;
  contract_validity_from: string | null;
  contract_validity_to: string | null;
  approved_hours_per_week: number | null;
  monthly_honorarium: number | null;
  status: string;
  notes?: string | null;
  created_at: string | null;
  updated_at: string | null;
  external_person?: {
    id: number;
    name: string;
    contact_email: string;
    phone?: string | null;
    designation?: string | null;
    organisation?: string | null;
    department?: string | null;
  } | null;
  category?: {
    id: number;
    category_code: string;
    name: string;
  } | null;
  academic_unit?: {
    id: number;
    name: string;
  } | null;
};

export type VisitingFacultyAppointmentInput = Omit<VisitingFacultyAppointment, 'id' | 'institution_id' | 'created_at' | 'updated_at' | 'external_person' | 'category' | 'academic_unit'>;

export type VisitingFacultyQualification = {
  id: number;
  institution_id: number;
  external_person_id: number;
  qualification_type: string;
  qualification_name: string;
  institution_name: string;
  field_of_study?: string | null;
  year_of_completion: string | null;
  grade_or_division?: string | null;
  details?: string | null;
  is_primary: boolean;
  created_at: string | null;
  updated_at: string | null;
};

export type VisitingFacultyQualificationInput = Omit<VisitingFacultyQualification, 'id' | 'institution_id' | 'created_at' | 'updated_at'>;

export type VisitingFacultyDocument = {
  id: number;
  institution_id: number;
  external_person_id: number;
  appointment_id: number | null;
  document_type: string;
  original_name: string;
  storage_path: string;
  mime_type?: string | null;
  size_bytes?: number | null;
  checksum_sha256?: string | null;
  status: string;
  verified_by: number | null;
  verification_note?: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type VisitingFacultyDocumentInput = Omit<VisitingFacultyDocument, 'id' | 'institution_id' | 'created_at' | 'updated_at'>;

export type VisitingFacultySubjectAllocation = {
  id: number;
  institution_id: number;
  appointment_id: number;
  subject_id: number;
  academic_session_id: number | null;
  academic_section_id: number | null;
  lecture_hours_per_week: number;
  tutorial_hours_per_week: number;
  practical_hours_per_week: number;
  honorarium_per_hour: number | null;
  allocation_type: string;
  status: string;
  notes?: string | null;
  created_at: string | null;
  updated_at: string | null;
  subject?: {
    id: number;
    code: string;
    name: string;
  } | null;
};

export type VisitingFacultySubjectAllocationInput = Omit<VisitingFacultySubjectAllocation, 'id' | 'institution_id' | 'created_at' | 'updated_at' | 'subject'>;

export type VisitingFacultyWorkload = {
  id: number;
  institution_id: number;
  appointment_id: number;
  subject_allocation_id: number | null;
  week_start_date?: string | null;
  month?: string | null;
  lecture_hours: number;
  tutorial_hours: number;
  practical_hours: number;
  total_hours: number;
  calculated_honorarium: number | null;
  status: string;
  notes?: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type VisitingFacultyWorkloadInput = Omit<VisitingFacultyWorkload, 'id' | 'institution_id' | 'created_at' | 'updated_at'>;

export type VisitingFacultyAttendance = {
  id: number;
  institution_id: number;
  appointment_id: number;
  subject_allocation_id: number | null;
  attendance_date: string | null;
  lecture_type: string | null;
  hours_conducted: number;
  hours_scheduled: number;
  student_count: number;
  status: string;
  leave_type?: string | null;
  remarks?: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type VisitingFacultyAttendanceInput = Omit<VisitingFacultyAttendance, 'id' | 'institution_id' | 'created_at' | 'updated_at'>;

export type VisitingFacultyClaim = {
  id: number;
  institution_id: number;
  appointment_id: number;
  claim_type: string;
  period_from: string | null;
  period_to: string | null;
  total_hours: number;
  total_amount: number | null;
  tds_deduction: number | null;
  net_amount: number | null;
  status: string;
  submitted_by: number | null;
  verified_by: number | null;
  approved_by: number | null;
  finance_handoff_id: number | null;
  submission_note?: string | null;
  verification_note?: string | null;
  approval_note?: string | null;
  created_at: string | null;
  updated_at: string | null;
  appointment?: {
    id: number;
    department: string;
    designation: string;
    external_person?: {
      name: string;
      contact_email: string;
    } | null;
  } | null;
  submitter?: { id: number; name: string; email: string } | null;
  verifier?: { id: number; name: string; email: string } | null;
  approver?: { id: number; name: string; email: string } | null;
  claim_lines?: VisitingFacultyClaimLine[] | null;
};

export type VisitingFacultyClaimInput = Omit<VisitingFacultyClaim, 'id' | 'institution_id' | 'created_at' | 'updated_at' | 'appointment' | 'submitter' | 'verifier' | 'approver' | 'claim_lines'>;

export type VisitingFacultyClaimLine = {
  id: number;
  institution_id: number;
  claim_id: number;
  line_type: string;
  description: string;
  quantity: number;
  rate: number | null;
  amount: number | null;
  effective_date?: string | null;
  subject_allocation_id: number | null;
  workload_id: number | null;
  created_at: string | null;
  updated_at: string | null;
};

export type VisitingFacultyClaimLineInput = Omit<VisitingFacultyClaimLine, 'id' | 'institution_id' | 'created_at' | 'updated_at'>;

export type VisitingFacultyRateSetting = {
  id: number;
  institution_id: number;
  visiting_faculty_category_id: number;
  assessment_type: string;
  rate_per_hour: number | null;
  ta_rate: number | null;
  da_rate: number | null;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
  notes?: string | null;
  created_at: string | null;
  updated_at: string | null;
  category?: {
    id: number;
    category_code: string;
    name: string;
  } | null;
};

export type VisitingFacultyRateSettingInput = Omit<VisitingFacultyRateSetting, 'id' | 'institution_id' | 'created_at' | 'updated_at' | 'category'>;

export type VisitingFacultyListResponse = {
  visiting_faculty: VisitingFacultyCategory[];
};

export type VisitingFacultyAppointmentListResponse = {
  appointments: VisitingFacultyAppointment[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

export type VisitingFacultyClaimListResponse = {
  claims: VisitingFacultyClaim[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
};

export type VisitingFacultyRateSettingListResponse = {
  rate_settings: VisitingFacultyRateSetting[];
};

export type VisitingFacultyCategoryListResponse = {
  categories: VisitingFacultyCategory[];
};

export type VisitingFaculty = {
  id: number;
  name: string | null;
  email: string | null;
  phone?: string | null;
  designation?: string | null;
  organisation?: string | null;
  department?: string | null;
  qualification?: string | null;
  expertise?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  is_active: boolean;
  user?: {
    id: number;
    email: string;
    email_verified_at: string | null;
  } | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type VisitingFacultyInput = Partial<
  Omit<VisitingFaculty, "id" | "user" | "created_at" | "updated_at">
>;
