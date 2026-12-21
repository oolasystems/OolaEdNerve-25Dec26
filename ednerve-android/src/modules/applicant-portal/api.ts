import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const APPLICANT_TOKEN_KEY = "ednerve_applicant_auth_token";
const APPLICANT_INSTITUTION_KEY = "ednerve_applicant_institution_code";

export const applicantInstitutionCode = {
  get: () => localStorage.getItem(APPLICANT_INSTITUTION_KEY),
  set: (code: string) =>
    localStorage.setItem(APPLICANT_INSTITUTION_KEY, code.toUpperCase()),
  clear: () => localStorage.removeItem(APPLICANT_INSTITUTION_KEY),
};

export const applicantToken = {
  get: () => localStorage.getItem(APPLICANT_TOKEN_KEY),
  set: (token: string) => localStorage.setItem(APPLICANT_TOKEN_KEY, token),
  clear: () => localStorage.removeItem(APPLICANT_TOKEN_KEY),
};

const publicClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json", "Content-Type": "application/json" },
  timeout: 30000,
});

// Do not set a default Content-Type here. Axios sets application/json for
// plain objects, but a default JSON content type makes it serialise FormData
// uploads to JSON (formDataToJSON), so Laravel never receives the file. Leaving
// the header unset lets the browser send multipart/form-data with its boundary.
export const applicantClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json" },
  timeout: 30000,
});

applicantClient.interceptors.request.use((config) => {
  const token = applicantToken.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export interface ApplicantProfile {
  id: number;
  institution_id: number;
  full_name: string;
  email: string;
  mobile_country_code?: string | null;
  mobile?: string | null;
  status: string;
  email_verified_at?: string | null;
  institution?: {
    id: number;
    code: string;
    name: string;
    slug?: string | null;
  } | null;
}

export const applicantApi = {
  async register(payload: {
    institution_code: string;
    full_name: string;
    email: string;
    mobile_country_code?: string;
    mobile: string;
  }) {
    const { data } = await publicClient.post(
      "/public/applicants/register",
      payload,
    );
    return data as { message: string };
  },

  async verifyEmail(payload: {
    institution_code: string;
    email: string;
    token: string;
  }) {
    const { data } = await publicClient.post(
      "/public/applicants/verify-email",
      payload,
    );
    return data as {
      message: string;
      next_step?: string;
      setup_token?: string;
    };
  },

  async resendVerification(payload: {
    institution_code: string;
    email: string;
  }) {
    const { data } = await publicClient.post(
      "/public/applicants/resend-verification",
      payload,
    );
    return data as { message: string };
  },

  async setPassword(payload: {
    institution_code: string;
    email: string;
    setup_token: string;
    password: string;
    password_confirmation: string;
  }) {
    const { data } = await publicClient.post(
      "/public/applicants/set-password",
      payload,
    );
    return data as { message: string };
  },

  async requestPasswordReset(payload: {
    institution_code: string;
    email: string;
  }) {
    const { data } = await publicClient.post(
      "/public/applicants/forgot-password",
      payload,
    );
    return data as { message: string };
  },

  async resetPassword(payload: {
    institution_code: string;
    email: string;
    token: string;
    password: string;
    password_confirmation: string;
  }) {
    const { data } = await publicClient.post(
      "/public/applicants/reset-password",
      payload,
    );
    return data as { message: string };
  },

  async login(payload: {
    institution_code: string;
    email: string;
    password: string;
  }) {
    const { data } = await publicClient.post("/public/applicants/login", {
      ...payload,
      device_name: "ednerve-applicant-web",
    });
    return data as { access_token: string; applicant: ApplicantProfile };
  },

  async me() {
    const { data } = await applicantClient.get("/applicants/auth/me");
    return (data.applicant ?? data.data ?? data) as ApplicantProfile;
  },

  async profile() {
    const { data } = await applicantClient.get("/applicant/profile");
    return data.applicant as ApplicantProfile & {
      mobile_verified_at?: string | null;
    };
  },
  async updateProfile(payload: {
    full_name: string;
    mobile_country_code?: string | null;
    mobile?: string | null;
  }) {
    const { data } = await applicantClient.put("/applicant/profile", payload);
    return data.applicant as ApplicantProfile & {
      mobile_verified_at?: string | null;
    };
  },
  async intakes() {
    const { data } = await applicantClient.get("/applicant/admissions/intakes");
    return data.data as AdmissionIntakeOption[];
  },
  async applications() {
    const { data } = await applicantClient.get("/applicant/applications");
    return data.data as ApplicantApplication[];
  },
  async admissionOffers() {
    const { data } = await applicantClient.get("/applicant/offers");
    return data.offers as ApplicantAdmissionOffer[];
  },
  async respondToAdmissionOffer(
    offerId: number,
    response: "accepted" | "rejected",
    remarks?: string,
  ) {
    const { data } = await applicantClient.post(`/applicant/offers/${offerId}/respond`, {
      response,
      remarks,
    });
    return data as { message: string };
  },
  async createApplication(intake_id: number) {
    const { data } = await applicantClient.post("/applicant/applications", {
      intake_id,
    });
    return data.application as ApplicantApplication;
  },
  async applicationPayments(applicationId: number) {
    const { data } = await applicantClient.get(
      `/applicant/applications/${applicationId}/payments`,
    );
    return data.payments as ApplicantPaymentOrder[];
  },
  async createApplicationPaymentOrder(applicationId: number) {
    const { data } = await applicantClient.post(
      `/applicant/applications/${applicationId}/payment/order`,
    );
    return data.order as {
      id: number;
      order_id: string;
      amount: number;
      currency: string;
      key_id: string;
      name: string;
      description: string;
      receipt: string;
    };
  },
  async verifyApplicationPayment(
    applicationId: number,
    payload: { order_id: string; payment_id: string; signature: string },
  ) {
    const { data } = await applicantClient.post(
      `/applicant/applications/${applicationId}/payment/verify`,
      payload,
    );
    return data as { message: string; paid: boolean };
  },
  async application(id: number) {
    const { data } = await applicantClient.get(`/applicant/applications/${id}`);
    return data.application as ApplicantApplication & Record<string, unknown>;
  },
  async updateApplication(id: number, payload: Record<string, unknown>) {
    const { data } = await applicantClient.put(
      `/applicant/applications/${id}`,
      payload,
    );
    return data.application as ApplicantApplication;
  },
  async applicationForm(id: number) {
    const { data } = await applicantClient.get(
      `/applicant/applications/${id}/form`,
    );
    return data as ApplicantApplicationForm;
  },
  async saveApplicationAnswers(id: number, answers: Record<string, unknown>) {
    const { data } = await applicantClient.put(
      `/applicant/applications/${id}/answers`,
      { answers },
    );
    return data as { message: string };
  },
  async saveQualifications(
    id: number,
    qualifications: ApplicantQualification[],
  ) {
    const { data } = await applicantClient.put(
      `/applicant/applications/${id}/qualifications`,
      { qualifications },
    );
    return data as { message: string };
  },
  async saveEntranceExams(id: number, entranceExams: ApplicantEntranceExam[]) {
    const { data } = await applicantClient.put(
      `/applicant/applications/${id}/entrance-exams`,
      { entrance_exams: entranceExams },
    );
    return data as { message: string };
  },
  async uploadApplicationDocument(
    id: number,
    documentType: string,
    file: File,
  ) {
    const payload = new FormData();
    payload.append("document_type", documentType);
    payload.append("file", file);
    // Let the browser/Axios set the multipart boundary; manually setting this
    // header can cause PHP to receive an empty or malformed upload body.
    // A 10 MB upload can exceed the client's default 30 s timeout on a slow
    // connection even though the API accepts files up to 10 MB.
    const { data } = await applicantClient.post(
      `/applicant/applications/${id}/documents`,
      payload,
      { timeout: 120000 },
    );
    return data.document as ApplicantApplicationDocument;
  },
  async extractApplicationDocument(id: number, documentId: number) {
    // AI extraction can take up to the server-side
    // NVIDIA_DOCUMENT_EXTRACTION_TIMEOUT (120 s by default); the default 30 s
    // client timeout would abort a successful extraction.
    const { data } = await applicantClient.post(
      `/applicant/applications/${id}/documents/${documentId}/extract`,
      undefined,
      { timeout: 180000 },
    );
    return data.extraction as ApplicantDocumentExtraction;
  },
  async submitApplication(id: number) {
    const { data } = await applicantClient.post(
      `/applicant/applications/${id}/submit`,
      {
        declaration_accepted: true,
      },
    );
    return data as {
      message: string;
      application: {
        id: number;
        application_number: string;
        status: string;
        submitted_at: string;
      };
    };
  },
  async clarifications(applicationId: number) {
    const { data } = await applicantClient.get(
      `/applicant/applications/${applicationId}/clarifications`,
    );
    return data.data as ApplicantClarification[];
  },
  async respondToClarification(
    applicationId: number,
    clarificationId: number,
    applicant_response: string,
  ) {
    const { data } = await applicantClient.post(
      `/applicant/applications/${applicationId}/clarifications/${clarificationId}/respond`,
      { applicant_response },
    );
    return data as { message: string; clarification: ApplicantClarification };
  },
  async logout() {
    try {
      await applicantClient.post("/applicants/auth/logout");
    } finally {
      applicantToken.clear();
    }
  },
};

export interface AdmissionIntakeOption {
  id: number;
  name: string;
  open_date: string;
  close_date: string;
  application_fee: string | null;
  seat_capacity: number;
  seats_remaining: number;
  programme: {
    id: number;
    code: string;
    name: string;
    level: string;
    academic_unit: { id: number; code: string; name: string } | null;
    faculty: { id: number; code: string; name: string } | null;
  } | null;
  academic_session: string | null;
}
export interface ApplicantPaymentOrder {
  id: number;
  order_number: string;
  purpose: string;
  amount: string;
  currency: string;
  status: "created" | "initiated" | "failed" | "paid" | string;
  provider?: string | null;
  provider_order_reference?: string | null;
  created_at?: string | null;
  paid_at?: string | null;
  transactions: {
    payment_id?: string | null;
    status: string;
    amount: string;
    currency: string;
    payment_method?: string | null;
    processed_at?: string | null;
  }[];
}

export interface ApplicantApplication {
  id: number;
  application_number: string;
  status: string;
  intake_id: number;
  programme?: string | null;
  programme_code?: string | null;
  intake?: string | null;
  academic_session?: string | null;
  full_name?: string | null;
  updated_at?: string;
}

export interface ApplicantFormField {
  id: number;
  field_key: string;
  label: string;
  field_type: string;
  help_text?: string | null;
  is_required: boolean;
  is_applicant_editable?: boolean;
  validation_rules?: Record<string, unknown>;
  options: { value: string; label: string }[];
}
export interface ApplicantFormSection {
  id: number;
  key: string;
  title: string;
  description?: string | null;
  required: boolean;
  fields: ApplicantFormField[];
}
export interface ApplicantQualificationSubject {
  id?: number;
  subject_id?: number | null;
  subject_code?: string | null;
  subject_name: string;
  subject_group?: string | null;
  maximum_marks: number | string | null;
  marks_obtained: number | string | null;
  percentage?: number | string | null;
  grade?: string | null;
  is_core?: boolean;
}
export interface ApplicantQualification {
  id?: number;
  qualification_level: string;
  qualifying_route_id?: number | null;
  qualification_name: string;
  board_or_university?: string;
  institution_name?: string;
  country?: string;
  state?: string;
  roll_number?: string;
  passing_year?: number | string | null;
  result_status?: string;
  maximum_marks?: number | string | null;
  marks_obtained?: number | string | null;
  cgpa?: number | string | null;
  percentage?: number | string | null;
  stream_or_subjects?: string;
  subjects?: ApplicantQualificationSubject[];
}
export interface ApplicantEntranceExam {
  id?: number;
  exam_name: string;
  exam_year?: string | null;
  registration_number?: string | null;
  roll_number?: string | null;
  paper_or_subject?: string | null;
  score?: number | string | null;
  maximum_score?: number | string | null;
  score_percentage?: number | string | null;
  percentile?: number | string | null;
  rank?: number | string | null;
  result_status?: string | null;
  scorecard_document_id?: number | null;
}
export interface ApplicantDocumentExtraction {
  document_type: string;
  full_name?: string | null;
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  category?: string | null;
  certificate_number?: string | null;
  board_or_university?: string | null;
  institution_name?: string | null;
  qualification_name?: string | null;
  passing_year?: number | null;
  roll_number?: string | null;
  result_status?: string | null;
  maximum_marks?: number | null;
  marks_obtained?: number | null;
  percentage?: number | null;
  stream_or_subjects?: string | null;
  exam_name?: string | null;
  exam_year?: string | null;
  registration_number?: string | null;
  paper_or_subject?: string | null;
  score?: number | null;
  maximum_score?: number | null;
  score_percentage?: number | null;
  percentile?: number | null;
  rank?: number | null;
  subjects: {
    subject_name: string;
    maximum_marks?: number | null;
    marks_obtained?: number | null;
    grade?: string | null;
  }[];
  confidence_note: string;
}
export interface ApplicantApplicationDocument {
  id: number;
  document_type: string;
  original_filename: string;
  mime_type?: string | null;
  file_size?: number | null;
  verification_status: string;
  review_notes?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}
export interface ApplicantQualifyingRoute {
  id: number;
  route_code: string;
  route_name: string;
  qualification_level: string;
  entry_type: "regular" | "lateral_entry";
  stream_or_discipline?: string | null;
  minimum_percentage?: number | string | null;
  subjects: Array<{
    subject_id: number;
    subject_code: string;
    subject_name: string;
    requirement_type: "required" | "optional";
    minimum_percentage?: number | string | null;
  }>;
}
export interface ApplicantApplicationForm {
  qualifying_routes?: ApplicantQualifyingRoute[];
  entrance_exams?: ApplicantEntranceExam[];
  merit_criteria?: {
    is_configured: boolean;
    academic_weightage: number | null;
    entrance_weightage: number | null;
    entrance_exam_name: string | null;
    academic_qualification_level: string | null;
    qualifying_subject_rules: { subjects?: Array<string | { subject_name: string; subject_group?: string | null; is_core?: boolean }> } | Record<string, unknown>;
  };
  documents: ApplicantApplicationDocument[];
  form_version: { id: number; version_number: number } | null;
  sections: ApplicantFormSection[];
  answers: Record<string, unknown>;
  qualifications: ApplicantQualification[];
  application: { id: number; status: string; application_number: string };
}

export interface ApplicantClarification {
  id: number;
  request_text: string;
  requested_fields: string[];
  status: "open" | "responded" | "resolved";
  due_at?: string | null;
  applicant_response?: string | null;
  responded_at?: string | null;
  created_at?: string;
}

export interface ApplicantAdmissionOffer {
  id: number;
  offer_number: string;
  offer_type: string;
  status: string;
  conditions?: string | null;
  issued_at: string;
  expires_at?: string | null;
  application_number: string;
}
