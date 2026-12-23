
/* ======================================================
   APPLICANT / ADMISSIONS API TYPES
   Shapes mirror the Laravel ApplicantRegistrationController,
   ApplicantAuthController, ApplicantPortalController,
   ApplicantApplicationFormController, ApplicantPaymentController,
   AdmissionOperationsController and PublicAdmissionController.
   ====================================================== */

export type ApplicantUser = {
  id: number;
  full_name: string;
  email: string;
  mobile_country_code: string | null;
  mobile: string | null;
  email_verified_at: string | null;
  last_login_at: string | null;
  institution: {
    id: number;
    code: string;
    name: string;
    slug: string;
  };
};

export type ApplicantLoginRequest = {
  institution_code: string;
  email: string;
  password: string;
  device_name?: string;
};

export type ApplicantLoginResponse = {
  message: string;
  token_type: string;
  access_token: string;
  expires_at: string | null;
  applicant: ApplicantUser;
};

export type ApplicantRegisterRequest = {
  institution_code: string;
  full_name: string;
  email: string;
  mobile_country_code?: string | null;
  mobile: string;
};

export type ApplicantVerifyEmailRequest = {
  institution_code: string;
  email: string;
  token: string;
};

export type ApplicantSetPasswordRequest = {
  institution_code: string;
  email: string;
  setup_token: string;
  password: string;
  password_confirmation: string;
};

export type ApplicantForgotPasswordRequest = {
  institution_code: string;
  email: string;
};

export type ApplicantResetPasswordRequest = {
  institution_code: string;
  email: string;
  token: string;
  password: string;
  password_confirmation: string;
};

export type ApplicantProfile = {
  id: number;
  full_name: string;
  email: string;
  mobile_country_code: string | null;
  mobile: string | null;
  email_verified_at: string | null;
  mobile_verified_at: string | null;
  institution: {
    id: number;
    code: string;
    name: string;
    slug: string;
  } | null;
};

export type UpdateApplicantProfileInput = {
  full_name?: string;
  mobile_country_code?: string | null;
  mobile?: string | null;
};

export type AdmissionIntake = {
  id: number;
  name: string;
  open_date: string | null;
  close_date: string | null;
  application_fee: number | null;
  seat_capacity: number | null;
  seats_remaining: number;
  programme: {
    id: number;
    code: string;
    name: string;
    level: string | null;
    duration_semesters: number | null;
    academic_unit: {
      id: number;
      code: string;
      name: string;
    } | null;
    faculty: {
      id: number;
      code: string;
      name: string;
    } | null;
  } | null;
  academic_session: string | null;
};

export type AdmissionApplication = {
  id: number;
  application_number: string;
  status: string;
  intake_id: number;
  programme: string | null;
  programme_code: string | null;
  intake: string | null;
  academic_session: string | null;
  application_fee: number | null;
  application_fee_paid: boolean;
  full_name: string | null;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  father_name: string | null;
  mother_name: string | null;
  dob: string | null;
  gender: string | null;
  category: string | null;
  nationality: string | null;
  phone: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  pin_code: string | null;
  last_exam_name: string | null;
  last_exam_board_or_univ: string | null;
  last_exam_year: number | null;
  last_exam_percentage: number | null;
  updated_at: string | null;
};

export type CreateApplicationInput = {
  intake_id: number;
};

export type AdmissionCreateApplicationInput = CreateApplicationInput;

export type AdmissionCreatePaymentOrderInput = {
  purpose: string;
  amount: number;
};

export type AdmissionQualifyingRoute = {
  id: number;
  name: string | null;
  subjects: {
    subject_id: number;
    subject_code: string | null;
    subject_name: string;
    requirement_type: string | null;
    minimum_percentage: number | null;
  }[];
};

export type UpdateApplicationInput = {
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  dob?: string | null;
  gender?: string | null;
  category?: string | null;
  nationality?: string | null;
  phone?: string | null;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  last_exam_name?: string | null;
  last_exam_board_or_univ?: string | null;
  last_exam_year?: number | null;
  last_exam_percentage?: number | null;
};

export type AdmissionFormSection = {
  id: number;
  key: string;
  title: string;
  description: string | null;
  required: boolean;
  fields: AdmissionFormField[];
};

export type AdmissionFormField = {
  id: number;
  field_key: string;
  field_type: string;
  label: string;
  is_required: boolean;
  is_visible: boolean;
  is_applicant_editable: boolean;
  is_sensitive: boolean;
  validation_rules: Record<string, unknown>;
  options: { value: string; label: string }[];
};

export type AdmissionFormResponse = {
  form_version: { id: number; version_number: number } | null;
  sections: AdmissionFormSection[];
  answers: Record<string, unknown>;
  qualifications: AdmissionApplicationQualification[];
  entrance_exams: AdmissionEntranceExam[];
  qualifying_routes: AdmissionQualifyingRoute[];
  merit_criteria: {
    academic_weightage: number | null;
    entrance_weightage: number | null;
    entrance_exam_name: string | null;
    academic_qualification_level: string | null;
    qualifying_subject_rules: unknown[];
    is_configured: boolean;
  };
  documents: AdmissionApplicationDocument[];
  application: { id: number; status: string; application_number: string };
};

export type AdmissionApplicationQualification = {
  id: number;
  qualification_level: string;
  qualifying_route_id: number | null;
  qualification_name: string;
  board_or_university: string | null;
  institution_name: string | null;
  country: string | null;
  state: string | null;
  roll_number: string | null;
  passing_year: number | null;
  result_status: string | null;
  maximum_marks: number | null;
  marks_obtained: number | null;
  cgpa: number | null;
  percentage: number | null;
  stream_or_subjects: string | null;
  sort_order: number;
  subjects: AdmissionQualificationSubject[];
};

export type AdmissionQualificationSubject = {
  id: number;
  subject_id: number | null;
  subject_code: string | null;
  subject_name: string;
  subject_group: string | null;
  maximum_marks: number | null;
  marks_obtained: number | null;
  percentage: number | null;
  grade: string | null;
  is_core: boolean;
  sort_order: number;
};

export type SaveQualificationsInput = {
  qualifications: {
    id?: number;
    qualification_level: string;
    qualifying_route_id?: number | null;
    qualification_name: string;
    board_or_university?: string | null;
    institution_name?: string | null;
    country?: string | null;
    state?: string | null;
    roll_number?: string | null;
    passing_year?: number | null;
    result_status?: string | null;
    maximum_marks?: number | null;
    marks_obtained?: number | null;
    cgpa?: number | null;
    percentage?: number | null;
    stream_or_subjects?: string | null;
    subjects?: {
      id?: number;
      subject_id?: number | null;
      subject_code?: string | null;
      subject_name: string;
      subject_group?: string | null;
      maximum_marks?: number | null;
      marks_obtained?: number | null;
      grade?: string | null;
      is_core?: boolean;
    }[];
  }[];
};

export type AdmissionSaveQualificationsInput = SaveQualificationsInput;

export type AdmissionSaveAnswersInput = {
  answers: Record<string, unknown>;
};

export type AdmissionEntranceExam = {
  id: number;
  exam_name: string | null;
  exam_year: string | null;
  registration_number: string | null;
  roll_number: string | null;
  paper_or_subject: string | null;
  score: number | null;
  maximum_score: number | null;
  score_percentage: number | null;
  percentile: number | null;
  rank: number | null;
  result_status: string | null;
  scorecard_document_id: number | null;
};

export type SaveEntranceExamsInput = {
  entrance_exams: {
    id?: number;
    exam_name?: string | null;
    exam_year?: string | null;
    registration_number?: string | null;
    roll_number?: string | null;
    paper_or_subject?: string | null;
    score?: number | null;
    maximum_score?: number | null;
    score_percentage?: number | null;
    percentile?: number | null;
    rank?: number | null;
    result_status?: string | null;
    scorecard_document_id?: number | null;
  }[];
};

export type AdmissionApplicationDocument = {
  id: number;
  document_type: string;
  original_filename: string;
  mime_type: string | null;
  file_size: number | null;
  verification_status: string;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string | null;
};

export type UploadDocumentInput = {
  document_type: string;
  file: { uri: string; name: string; type: string };
};

export type AdmissionClarification = {
  id: number;
  request_text: string;
  requested_fields: string[];
  status: string;
  due_at: string | null;
  applicant_response: string | null;
  responded_at: string | null;
  created_at: string | null;
};

export type RespondToClarificationInput = {
  applicant_response: string;
};

export type AdmissionOffer = {
  id: number;
  application_number: string;
  programme: string | null;
  intake: string | null;
  status: string;
  offered_at: string | null;
  respond_by: string | null;
};

export type RespondToOfferInput = {
  response: "accept" | "reject" | "defer";
};

export type AdmissionPayment = {
  id: number;
  purpose: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string | null;
  paid_at: string | null;
};

export type CreatePaymentOrderInput = {
  purpose: string;
  amount: number;
};

export type VerifyPaymentInput = {
  payment_id: number;
  transaction_reference: string;
};

export type PublicInstitution = {
  code: string;
  name: string;
  slug: string;
  applicant_portal_origin: string | null;
  applicant_portal_entry_path: string | null;
};

/* ======================================================
   ALIASES for service import compatibility
   ====================================================== */

export type AdmissionForgotPasswordRequest = ApplicantForgotPasswordRequest;
export type AdmissionInstitution = PublicInstitution;
export type AdmissionLoginRequest = ApplicantLoginRequest;
export type AdmissionLoginResponse = ApplicantLoginResponse;
export type AdmissionProfile = ApplicantProfile;
export type AdmissionRegisterRequest = ApplicantRegisterRequest;
export type AdmissionResetPasswordRequest = ApplicantResetPasswordRequest;
export type AdmissionSaveEntranceExamsInput = SaveEntranceExamsInput;
export type AdmissionUpdateApplicationInput = UpdateApplicationInput;
export type AdmissionUpdateProfileInput = UpdateApplicantProfileInput;
export type AdmissionVerifyEmailRequest = ApplicantVerifyEmailRequest;
export type AdmissionSetPasswordRequest = ApplicantSetPasswordRequest;
