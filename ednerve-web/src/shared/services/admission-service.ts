import apiClient from "../lib/api-client";

import type {
  ApplicationRow,
  ApplicationDetailResponse,
  ApplicationReviewDocument,
  ApplicationClarification,
  ApplicationListResponse,
  AdmissionIntake,
  CreateAdmissionIntakePayload,
  DecisionPayload,
  UpdateAdmissionIntakePayload,
  AdmissionsDashboardResponse,
} from "../types/admission";

export type AdmissionFormLevel = "UG" | "PG" | "PHD";
export interface AdmissionFormOption {
  value: string;
  label: string;
  id?: number;
  is_active?: boolean;
}
export interface AdmissionFormField {
  id?: number;
  field_key: string;
  label: string;
  field_type: string;
  help_text?: string | null;
  is_required: boolean;
  is_visible: boolean;
  is_applicant_editable: boolean;
  is_sensitive: boolean;
  options: AdmissionFormOption[];
}
export interface AdmissionFormSection {
  id?: number;
  section_key: string;
  title: string;
  description?: string | null;
  is_visible: boolean;
  is_required: boolean;
  fields: AdmissionFormField[];
}
export interface AdmissionFormVersion {
  id: number;
  version_number: number;
  status: string;
  published_at?: string | null;
}
export interface AdmissionFormTemplate {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  status: string;
  admission_level: AdmissionFormLevel;
  programme_id: number | null;
  intake_id: number | null;
  programme_code?: string | null;
  programme_name?: string | null;
  programme_level?: string | null;
  intake_name?: string | null;
  versions: AdmissionFormVersion[];
}
export interface AdmissionFormTemplatesResponse {
  templates: AdmissionFormTemplate[];
}
export interface AdmissionFormDetailResponse {
  template: Omit<AdmissionFormTemplate, "versions">;
  version: AdmissionFormVersion;
  sections: AdmissionFormSection[];
}

export const admissionService = {
  async getDashboard(): Promise<AdmissionsDashboardResponse> {
    const response = await apiClient.get<AdmissionsDashboardResponse>(
      "/admissions/dashboard",
    );
    return response.data;
  },

  // ---------- Intakes ----------
  async getIntakes(): Promise<{ intakes: AdmissionIntake[] }> {
    const response = await apiClient.get<{ intakes: AdmissionIntake[] }>(
      "/admissions/intakes",
    );
    return response.data;
  },

  async createIntake(
    payload: CreateAdmissionIntakePayload,
  ): Promise<{ message: string; intake: AdmissionIntake }> {
    const response = await apiClient.post("/admissions/intakes", payload);
    return response.data;
  },

  async updateIntake(
    id: number,
    payload: UpdateAdmissionIntakePayload,
  ): Promise<{ message: string; intake: AdmissionIntake }> {
    const response = await apiClient.patch(
      `/admissions/intakes/${id}`,
      payload,
    );
    return response.data;
  },

  async deleteIntake(id: number): Promise<{ message: string }> {
    const response = await apiClient.delete(`/admissions/intakes/${id}`);
    return response.data;
  },

  // ---------- Applications ----------
  async getApplications(params: {
    page?: number;
    intake_id?: number;
    status?: string;
    document_status?: "pending" | "returned" | "verified" | "complete";
    q?: string;
    per_page?: number;
  }): Promise<ApplicationListResponse> {
    const response = await apiClient.get<ApplicationListResponse>(
      "/admissions/applications",
      { params },
    );
    return response.data;
  },

  async getApplication(id: number): Promise<ApplicationDetailResponse> {
    const response = await apiClient.get<ApplicationDetailResponse>(
      `/admissions/applications/${id}`,
    );
    return response.data;
  },

  async downloadApplicationDocument(
    applicationId: number,
    document: ApplicationReviewDocument,
  ): Promise<Blob> {
    const response = await apiClient.get(
      `/admissions/applications/${applicationId}/documents/${document.id}`,
      { responseType: "blob" },
    );
    return response.data as Blob;
  },

  async createClarification(
    id: number,
    payload: {
      request_text: string;
      requested_fields?: string[];
      due_at?: string | null;
    },
  ) {
    const response = await apiClient.post(
      `/admissions/applications/${id}/clarifications`,
      payload,
    );
    return response.data as {
      message: string;
      clarification: ApplicationClarification;
    };
  },

  async resolveClarification(
    id: number,
    clarificationId: number,
    resolution_notes?: string,
  ) {
    const response = await apiClient.patch(
      `/admissions/applications/${id}/clarifications/${clarificationId}/resolve`,
      { resolution_notes },
    );
    return response.data as {
      message: string;
      clarification: ApplicationClarification;
    };
  },

  async verifyDocument(
    id: number,
    documentId: number,
    payload: {
      verification_status: "verified" | "returned";
      review_notes?: string;
    },
  ) {
    const response = await apiClient.patch(
      `/admissions/applications/${id}/documents/${documentId}/verification`,
      payload,
    );
    return response.data as {
      message: string;
      document: {
        id: number;
        verification_status: string;
        review_notes?: string | null;
      };
    };
  },

  async decideApplication(
    id: number,
    payload: DecisionPayload,
  ): Promise<{
    message: string;
    application: ApplicationRow;
    fee_preparation?: {
      prepared?: boolean;
      message?: string;
      activation_email_sent?: boolean | null;
      student?: {
        id: number;
        user_id: number;
        name: string;
        email: string;
        account_status: string;
        enrollment_status: string;
      };
      first_year_fee?: { amount: number; currency: string };
    } | null;
  }> {
    const response = await apiClient.patch(
      `/admissions/applications/${id}/decision`,
      payload,
    );
    return response.data;
  },

  async prepareStudentFeePayment(id: number): Promise<{
    message: string;
    activation_required: boolean;
    activation_email_sent: boolean | null;
    student: {
      id: number;
      user_id: number;
      name: string;
      email: string;
      account_status: string;
      enrollment_status: string;
    };
    first_year_fee: { amount: number; currency: string };
  }> {
    const response = await apiClient.post(
      `/admissions/applications/${id}/prepare-student-fee-payment`,
    );
    return response.data;
  },

  async enrollApplicant(id: number): Promise<{
    message: string;
    application: ApplicationRow;
    already_enrolled: boolean;
    activation_required: boolean;
    activation_email_sent: boolean | null;
    student: {
      id: number;
      registration_number: string;
      name: string;
      email: string;
      account_status: string;
      enrollment_status: string;
      programme_id: number | null;
      academic_session_id: number | null;
    };
  }> {
    const response = await apiClient.post(
      `/admissions/applications/${id}/enroll`,
    );
    return response.data;
  },

  async resendStudentActivation(
    id: number,
  ): Promise<{ message: string; activation_email_sent: boolean; password_reset_email_sent?: boolean; credential_email_sent?: boolean }> {
    const response = await apiClient.post(
      `/admissions/applications/${id}/resend-student-activation`,
    );
    return response.data;
  },
  // ---------- Configurable admission forms ----------
  async getFormTemplates(): Promise<AdmissionFormTemplatesResponse> {
    const response =
      await apiClient.get<AdmissionFormTemplatesResponse>("/admissions/forms");
    return response.data;
  },
  async getFormTemplate(
    id: number,
    versionId?: number,
  ): Promise<AdmissionFormDetailResponse> {
    const response = await apiClient.get<AdmissionFormDetailResponse>(
      `/admissions/forms/${id}`,
      {
        params: versionId ? { version_id: versionId } : {},
      },
    );
    return response.data;
  },
  async createFormTemplate(payload: {
    code: string;
    name: string;
    description?: string;
    admission_level: AdmissionFormLevel;
    programme_id?: number | null;
    intake_id?: number | null;
  }): Promise<{ template_id: number; message: string }> {
    const response = await apiClient.post<{
      template_id: number;
      message: string;
    }>("/admissions/forms", payload);
    return response.data;
  },
  async saveFormTemplate(
    id: number,
    versionId: number,
    payload: {
      name?: string;
      description?: string;
      sections: AdmissionFormSection[];
    },
  ): Promise<{ message: string }> {
    const response = await apiClient.put<{ message: string }>(
      `/admissions/forms/${id}`,
      {
        ...payload,
        version_id: versionId,
      },
    );
    return response.data;
  },
  async createFormVersion(
    id: number,
  ): Promise<{ version_id: number; message: string }> {
    const response = await apiClient.post<{
      version_id: number;
      message: string;
    }>(`/admissions/forms/${id}/versions`);
    return response.data;
  },
  async publishFormVersion(
    id: number,
    versionId: number,
  ): Promise<{ message: string }> {
    const response = await apiClient.post<{ message: string }>(
      `/admissions/forms/${id}/versions/${versionId}/publish`,
    );
    return response.data;
  },
};


export interface ProgrammeQualifyingRouteSubject {
  subject_id: number;
  subject_code: string;
  subject_name: string;
  requirement_type: "required" | "optional";
  minimum_percentage: number | null;
}
export interface ProgrammeQualifyingRoute {
  id?: number;
  route_code: string;
  route_name: string;
  qualification_level: string;
  entry_type: "regular" | "lateral_entry";
  stream_or_discipline: string | null;
  minimum_percentage: number | null;
  is_active: boolean;
  subjects: ProgrammeQualifyingRouteSubject[];
}
export interface InstitutionSubjectOption {
  id: number;
  code: string;
  name: string;
  status: string;
}
export const qualifyingRouteService = {
  async getRoutes(programmeId: number): Promise<{ routes: ProgrammeQualifyingRoute[] }> {
    const response = await apiClient.get(`/admissions/programmes/${programmeId}/qualifying-routes`);
    return response.data;
  },
  async saveRoutes(programmeId: number, routes: ProgrammeQualifyingRoute[]): Promise<{ routes: ProgrammeQualifyingRoute[] }> {
    const response = await apiClient.put(`/admissions/programmes/${programmeId}/qualifying-routes`, { routes });
    return response.data;
  },
  async getSubjects(): Promise<{ subjects: InstitutionSubjectOption[] }> {
    const response = await apiClient.get("/subjects?status=active");
    return response.data;
  },
};

export interface EligibilityCriteria {
  minimum_qualification_level?: string;
  minimum_percentage?: number | null;
  required_subjects?: string[];
  entrance_exam_name?: string;
  minimum_percentile?: number | null;
  require_verified_documents?: boolean;
}

export interface EligibilityIntakeRow {
  id: number;
  name: string;
  programme: {
    id: number;
    code: string;
    name: string;
    level?: string | null;
  } | null;
  session: { id: number; code: string; name: string } | null;
  applications_count: number;
  criteria_configured: boolean;
  assessments: {
    eligible: number;
    not_eligible: number;
    manual_verification: number;
    pending_verification: number;
  };
}

export interface EligibilityApplicant {
  id: number;
  application_number: string;
  applicant_name: string;
  status: string;
  qualifications: Array<{
    qualification_level: string;
    qualification_name: string;
    result_status: string;
    percentage: string | null;
    stream_or_subjects: string | null;
    subjects?: Array<{ subject_name: string; maximum_marks: string | null; marks_obtained: string | null; percentage: string | null }>;
  }>;
  entrance_exams: Array<{
    exam_name: string;
    percentile: string | null;
    score: string | null;
    rank: number | null;
  }>;
  assessment: {
    id: number;
    status: string;
    checks: Array<{ criterion: string; result: string; detail: string }>;
    remarks: string | null;
    assessed_at: string | null;
  } | null;
}

export const eligibilityService = {
  async getIntakes(): Promise<{ intakes: EligibilityIntakeRow[] }> {
    const response = await apiClient.get("/admissions/eligibility/intakes");
    return response.data;
  },
  async getIntake(id: number): Promise<{
    intake: EligibilityIntakeRow;
    criteria: EligibilityCriteria | null;
    qualifying_routes: ProgrammeQualifyingRoute[];
    administrator_notes: string | null;
    applications: EligibilityApplicant[];
  }> {
    const response = await apiClient.get(
      `/admissions/eligibility/intakes/${id}`,
    );
    return response.data;
  },
  async saveCriteria(
    id: number,
    payload: { criteria: EligibilityCriteria; administrator_notes?: string },
  ): Promise<{ message: string; criteria: EligibilityCriteria }> {
    const response = await apiClient.put(
      `/admissions/eligibility/intakes/${id}/criteria`,
      payload,
    );
    return response.data;
  },
  async assess(
    applicationId: number,
    remarks?: string,
  ): Promise<{
    message: string;
    assessment: {
      status: string;
      checks: Array<{ criterion: string; result: string; detail: string }>;
    };
  }> {
    const response = await apiClient.post(
      `/admissions/eligibility/applications/${applicationId}/assess`,
      { remarks },
    );
    return response.data;
  },
};

export type StudentIdentifierComponentType =
  | "static"
  | "year"
  | "level"
  | "faculty"
  | "school"
  | "department"
  | "programme"
  | "sequence";

export interface StudentIdentifierComponent {
  type: StudentIdentifierComponentType;
  value?: string;
  format?: "YY" | "YYYY";
  length?: number;
  use_mapping?: boolean;
  mapping_required?: boolean;
  separator_before?: string;
}

export interface StudentIdentifierConfiguration {
  enabled: boolean;
  label: string;
  separator: string;
  sequence: { length: number; start: number; scope: string[] };
  components: StudentIdentifierComponent[];
}

export interface PrnCodeMapping {
  id?: number;
  mapping_type: "level" | "faculty" | "school" | "department" | "programme";
  source_code: string;
  prn_code: string;
  label: string | null;
  is_active: boolean;
}
export interface PrnProgrammeOption {
  id: number;
  code: string;
  name: string;
  level: string;
  faculty_code: string;
  faculty_name?: string | null;
  school_code: string;
  school_name?: string | null;
  department_code: string;
  department_name?: string | null;
}
export interface PrnAcademicMasterOption {
  id?: number;
  code: string;
  name: string;
  faculty_id?: number | null;
  school_id?: number | null;
  level?: string;
}
export interface PrnConfigurationResponse {
  academic_master_options: {
    levels: Array<{ code: string; name: string }>;
    faculties: PrnAcademicMasterOption[];
    schools: PrnAcademicMasterOption[];
    departments: PrnAcademicMasterOption[];
    programmes: PrnProgrammeOption[];
  };
  configuration: StudentIdentifierConfiguration;
  mappings: PrnCodeMapping[];
  programme_options: PrnProgrammeOption[];
  session_options: Array<{
    id: number;
    code: string;
    name: string;
    start_date: string | null;
  }>;
  component_types: StudentIdentifierComponentType[];
  audit_history: Array<{
    id: number;
    event: string;
    description: string | null;
    actor_user_id: number | null;
    actor_name?: string | null;
    created_at: string;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
  }>;
}
export const prnConfigurationService = {
  async get() {
    const response = await apiClient.get<PrnConfigurationResponse>(
      "/admissions/prn-mappings",
    );
    return response.data;
  },
  async saveConfiguration(configuration: StudentIdentifierConfiguration) {
    const response = await apiClient.put(
      "/admissions/student-identifier-configuration",
      { configuration },
    );
    return response.data as {
      message: string;
      configuration: StudentIdentifierConfiguration;
    };
  },
  async saveMappings(mappings: PrnCodeMapping[]) {
    const response = await apiClient.put("/admissions/prn-mappings", {
      mappings,
    });
    return response.data as { message: string; mappings: PrnCodeMapping[] };
  },
  async preview(payload: {
    programme_id: number;
    academic_session_id: number;
    admission_year?: number;
  }) {
    const response = await apiClient.post(
      "/admissions/prn-mappings/preview",
      payload,
    );
    return response.data as {
      identifier: string;
      components: Record<string, string[]>;
      complete: boolean;
    };
  },
};
