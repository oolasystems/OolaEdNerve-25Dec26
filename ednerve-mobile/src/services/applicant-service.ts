
import api from "@/config/api";

import type {
  AdmissionApplication,
  AdmissionApplicationDocument,
  AdmissionApplicationQualification,
  AdmissionClarification,
  AdmissionCreateApplicationInput,
  AdmissionCreatePaymentOrderInput,
  AdmissionEntranceExam,
  AdmissionForgotPasswordRequest,
  AdmissionFormSection,
  AdmissionInstitution,
  AdmissionIntake,
  AdmissionLoginRequest,
  AdmissionLoginResponse,
  AdmissionOffer,
  AdmissionPayment,
  AdmissionProfile,
  AdmissionQualifyingRoute,
  AdmissionRegisterRequest,
  AdmissionResetPasswordRequest,
  AdmissionSaveAnswersInput,
  AdmissionSaveEntranceExamsInput,
  AdmissionSaveQualificationsInput,
  AdmissionSetPasswordRequest,
  AdmissionUpdateApplicationInput,
  AdmissionVerifyEmailRequest,
  ApplicantUser,
  RespondToClarificationInput,
  RespondToOfferInput,
  UpdateApplicantProfileInput,
  UploadDocumentInput,
  VerifyPaymentInput,
} from "@/types/applicant";

/* ======================================================
   APPLICANT / ADMISSIONS API SERVICE
   Public endpoints carry no bearer token. Authenticated
   endpoints receive the applicant token explicitly in
   the request config so the institution auth interceptor
   (which reads a separate storage key) never interferes.
   ====================================================== */

function getAuthConfig(token?: string) {
  return token
    ? {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    : undefined;
}

class ApplicantService {
  /* ----------------------------------------------------
     PUBLIC: REGISTRATION
     POST /public/applicants/register
  ---------------------------------------------------- */

  async register(payload: AdmissionRegisterRequest): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      "/public/applicants/register",
      {
        institution_code: payload.institution_code,
        full_name: payload.full_name.trim(),
        email: payload.email.trim(),
        mobile_country_code: payload.mobile_country_code ?? null,
        mobile: payload.mobile.trim(),
      },
    );

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: RESEND VERIFICATION
     POST /public/applicants/resend-verification
  ---------------------------------------------------- */

  async resendVerification(payload: {
    institution_code: string;
    email: string;
  }): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      "/public/applicants/resend-verification",
      {
        institution_code: payload.institution_code,
        email: payload.email.trim(),
      },
    );

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: VERIFY EMAIL
     POST /public/applicants/verify-email
  ---------------------------------------------------- */

  async verifyEmail(payload: AdmissionVerifyEmailRequest): Promise<{
    message: string;
    next_step: string;
    setup_token: string;
  }> {
    const { data } = await api.post<
      {
        message: string;
        next_step: string;
        setup_token: string;
      }
    >("/public/applicants/verify-email", {
      institution_code: payload.institution_code,
      email: payload.email.trim(),
      token: payload.token,
    });

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: SET PASSWORD
     POST /public/applicants/set-password
  ---------------------------------------------------- */

  async setPassword(payload: AdmissionSetPasswordRequest): Promise<{
    message: string;
  }> {
    const { data } = await api.post<{ message: string }>(
      "/public/applicants/set-password",
      {
        institution_code: payload.institution_code,
        email: payload.email.trim(),
        setup_token: payload.setup_token,
        password: payload.password,
        password_confirmation: payload.password_confirmation,
      },
    );

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: LOGIN
     POST /public/applicants/login
  ---------------------------------------------------- */

  async login(payload: AdmissionLoginRequest): Promise<AdmissionLoginResponse> {
    const { data } = await api.post<AdmissionLoginResponse>(
      "/public/applicants/login",
      {
        institution_code: payload.institution_code,
        email: payload.email.trim(),
        password: payload.password,
        device_name: payload.device_name ?? "OolaEdNerve Mobile",
      },
    );

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: FORGOT PASSWORD
     POST /public/applicants/forgot-password
  ---------------------------------------------------- */

  async forgotPassword(payload: AdmissionForgotPasswordRequest): Promise<{
    message: string;
  }> {
    const { data } = await api.post<{ message: string }>(
      "/public/applicants/forgot-password",
      {
        institution_code: payload.institution_code,
        email: payload.email.trim(),
      },
    );

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: RESET PASSWORD
     POST /public/applicants/reset-password
  ---------------------------------------------------- */

  async resetPassword(payload: AdmissionResetPasswordRequest): Promise<{
    message: string;
  }> {
    const { data } = await api.post<{ message: string }>(
      "/public/applicants/reset-password",
      {
        institution_code: payload.institution_code,
        email: payload.email.trim(),
        token: payload.token,
        password: payload.password,
        password_confirmation: payload.password_confirmation,
      },
    );

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: INSTITUTION LOOKUP
     GET /public/admissions/{institutionCode}
  ---------------------------------------------------- */

  async getInstitution(code: string): Promise<AdmissionInstitution> {
    const { data } = await api.get<AdmissionInstitution>(
      `/public/admissions/${encodeURIComponent(code)}`,
    );

    return data;
  }

  /* ----------------------------------------------------
     PUBLIC: APPLICATION STATUS (no auth)
     POST /public/admissions/{institutionCode}/application-status
  ---------------------------------------------------- */

  async checkApplicationStatus(payload: {
    institution_code: string;
    email: string;
    application_number?: string | null;
  }): Promise<{
    message: string;
    application?: AdmissionApplication | null;
  }> {
    const { data } = await api.post<
      {
        message: string;
        application?: AdmissionApplication | null;
      }
    >(
      `/public/admissions/${encodeURIComponent(
        payload.institution_code,
      )}/application-status`,
      {
        email: payload.email.trim(),
        application_number: payload.application_number ?? null,
      },
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: ME
     GET /applicants/auth/me
  ---------------------------------------------------- */

  async me(token: string): Promise<ApplicantUser> {
    const { data } = await api.get<{ applicant: ApplicantUser }>(
      "/applicants/auth/me",
      getAuthConfig(token),
    );

    return data.applicant;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: LOGOUT
     POST /applicants/auth/logout
  ---------------------------------------------------- */

  async logout(token: string): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      "/applicants/auth/logout",
      {},
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: PROFILE
     GET /applicant/profile
  ---------------------------------------------------- */

  async getProfile(token: string): Promise<AdmissionProfile> {
    const { data } = await api.get<{ applicant: AdmissionProfile }>(
      "/applicant/profile",
      getAuthConfig(token),
    );

    return data.applicant;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: UPDATE PROFILE
     PUT /applicant/profile
  ---------------------------------------------------- */

  async updateProfile(
    token: string,
    payload: UpdateApplicantProfileInput,
  ): Promise<{ message: string; applicant: AdmissionProfile }> {
    const { data } = await api.post<
      { message: string; applicant: AdmissionProfile }
    >("/applicant/profile", payload, getAuthConfig(token));

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: INTAKES
     GET /applicant/admissions/intakes
  ---------------------------------------------------- */

  async getIntakes(token: string): Promise<AdmissionIntake[]> {
    const { data } = await api.get<{ data: AdmissionIntake[] }>(
      "/applicant/admissions/intakes",
      getAuthConfig(token),
    );

    return data.data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: APPLICATIONS LIST
     GET /applicant/applications
  ---------------------------------------------------- */

  async getApplications(token: string): Promise<AdmissionApplication[]> {
    const { data } = await api.get<{ data: AdmissionApplication[] }>(
      "/applicant/applications",
      getAuthConfig(token),
    );

    return data.data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: CREATE APPLICATION (DRAFT)
     POST /applicant/applications
  ---------------------------------------------------- */

  async createApplication(
    token: string,
    payload: AdmissionCreateApplicationInput,
  ): Promise<{ message: string; application: AdmissionApplication }> {
    const { data } = await api.post<
      { message: string; application: AdmissionApplication }
    >("/applicant/applications", payload, getAuthConfig(token));

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: SHOW APPLICATION
     GET /applicant/applications/{id}
  ---------------------------------------------------- */

  async getApplication(
    token: string,
    id: number,
  ): Promise<{ application: AdmissionApplication }> {
    const { data } = await api.get<{ application: AdmissionApplication }>(
      `/applicant/applications/${id}`,
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: UPDATE APPLICATION (DRAFT ONLY)
     PUT /applicant/applications/{id}
  ---------------------------------------------------- */

  async updateApplication(
    token: string,
    id: number,
    payload: AdmissionUpdateApplicationInput,
  ): Promise<{ message: string; application: AdmissionApplication }> {
    const { data } = await api.post<
      { message: string; application: AdmissionApplication }
    >(`/applicant/applications/${id}`, payload, getAuthConfig(token));

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: FORM
     GET /applicant/applications/{id}/form
  ---------------------------------------------------- */

  async getForm(token: string, id: number): Promise<{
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
  }> {
    const { data } = await api.get<
      {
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
        application: {
          id: number;
          status: string;
          application_number: string;
        };
      }
    >(`/applicant/applications/${id}/form`, getAuthConfig(token));

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: SAVE ANSWERS
     PUT /applicant/applications/{id}/answers
  ---------------------------------------------------- */

  async saveAnswers(
    token: string,
    id: number,
    payload: AdmissionSaveAnswersInput,
  ): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      `/applicant/applications/${id}/answers`,
      payload,
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: SAVE QUALIFICATIONS
     PUT /applicant/applications/{id}/qualifications
  ---------------------------------------------------- */

  async saveQualifications(
    token: string,
    id: number,
    payload: AdmissionSaveQualificationsInput,
  ): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      `/applicant/applications/${id}/qualifications`,
      payload,
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: SAVE ENTRANCE EXAMS
     PUT /applicant/applications/{id}/entrance-exams
  ---------------------------------------------------- */

  async saveEntranceExams(
    token: string,
    id: number,
    payload: AdmissionSaveEntranceExamsInput,
  ): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      `/applicant/applications/${id}/entrance-exams`,
      payload,
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: UPLOAD DOCUMENT
     POST /applicant/applications/{id}/documents
  ---------------------------------------------------- */

  async uploadDocument(
    token: string,
    id: number,
    payload: UploadDocumentInput,
  ): Promise<{ message: string; document: AdmissionApplicationDocument }> {
    const formData = new FormData();
    formData.append("document_type", payload.document_type);
    formData.append("file", {
      uri: payload.file.uri,
      name: payload.file.name,
      type: payload.file.type,
    } as unknown as Blob);

    const { data } = await api.post<
      { message: string; document: AdmissionApplicationDocument }
    >(`/applicant/applications/${id}/documents`, formData, {
      ...getAuthConfig(token),
      headers: {
        ...(getAuthConfig(token)?.headers as Record<string, string>),
        "Content-Type": "multipart/form-data",
      },
    });

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: SUBMIT APPLICATION
     POST /applicant/applications/{id}/submit
  ---------------------------------------------------- */

  async submitApplication(
    token: string,
    id: number,
  ): Promise<{
    message: string;
    application: { id: number; application_number: string; status: string; submitted_at: string };
  }> {
    const { data } = await api.post<
      {
        message: string;
        application: {
          id: number;
          application_number: string;
          status: string;
          submitted_at: string;
        };
      }
    >(`/applicant/applications/${id}/submit`, { declaration_accepted: true }, getAuthConfig(token));

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: CLARIFICATIONS
     GET /applicant/applications/{id}/clarifications
  ---------------------------------------------------- */

  async getClarifications(
    token: string,
    id: number,
  ): Promise<{ data: AdmissionClarification[] }> {
    const { data } = await api.get<{ data: AdmissionClarification[] }>(
      `/applicant/applications/${id}/clarifications`,
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: RESPOND TO CLARIFICATION
     POST /applicant/applications/{id}/clarifications/{clarificationId}/respond
  ---------------------------------------------------- */

  async respondToClarification(
    token: string,
    id: number,
    clarificationId: number,
    payload: RespondToClarificationInput,
  ): Promise<{ message: string; clarification: AdmissionClarification }> {
    const { data } = await api.post<
      { message: string; clarification: AdmissionClarification }
    >(
      `/applicant/applications/${id}/clarifications/${clarificationId}/respond`,
      payload,
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: PAYMENTS
     GET /applicant/applications/{id}/payments
  ---------------------------------------------------- */

  async getPayments(token: string, id: number): Promise<AdmissionPayment[]> {
    const { data } = await api.get<{ data: AdmissionPayment[] }>(
      `/applicant/applications/${id}/payments`,
      getAuthConfig(token),
    );

    return data.data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: CREATE PAYMENT ORDER
     POST /applicant/applications/{id}/payment/order
  ---------------------------------------------------- */

  async createPaymentOrder(
    token: string,
    id: number,
    payload: AdmissionCreatePaymentOrderInput,
  ): Promise<{ message: string; order?: unknown }> {
    const { data } = await api.post<
      { message: string; order?: unknown }
    >(`/applicant/applications/${id}/payment/order`, payload, getAuthConfig(token));

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: VERIFY PAYMENT
     POST /applicant/applications/{id}/payment/verify
  ---------------------------------------------------- */

  async verifyPayment(
    token: string,
    id: number,
    payload: VerifyPaymentInput,
  ): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      `/applicant/applications/${id}/payment/verify`,
      payload,
      getAuthConfig(token),
    );

    return data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: OFFERS
     GET /applicant/offers
  ---------------------------------------------------- */

  async getOffers(token: string): Promise<AdmissionOffer[]> {
    const { data } = await api.get<{ data: AdmissionOffer[] }>(
      "/applicant/offers",
      getAuthConfig(token),
    );

    return data.data;
  }

  /* ----------------------------------------------------
     AUTHENTICATED: RESPOND TO OFFER
     POST /applicant/offers/{offerId}/respond
  ---------------------------------------------------- */

  async respondToOffer(
    token: string,
    offerId: number,
    payload: RespondToOfferInput,
  ): Promise<{ message: string; offer: AdmissionOffer }> {
    const { data } = await api.post<
      { message: string; offer: AdmissionOffer }
    >(`/applicant/offers/${offerId}/respond`, payload, getAuthConfig(token));

    return data;
  }
}

export const applicantService = new ApplicantService();
