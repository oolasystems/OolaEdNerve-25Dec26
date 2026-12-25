import apiClient from "../lib/api-client";

import type {
  VisitingFaculty,
  VisitingFacultyInput,
  VisitingFacultyCategory,
  VisitingFacultyCategoryInput,
  VisitingFacultyAppointment,
  VisitingFacultyAppointmentInput,
  VisitingFacultyQualification,
  VisitingFacultyQualificationInput,
  VisitingFacultyDocument,
  VisitingFacultySubjectAllocation,
  VisitingFacultySubjectAllocationInput,
  VisitingFacultyWorkload,
  VisitingFacultyWorkloadInput,
  VisitingFacultyAttendance,
  VisitingFacultyAttendanceInput,
  VisitingFacultyClaim,
  VisitingFacultyClaimInput,
  VisitingFacultyClaimLine,
  VisitingFacultyClaimLineInput,
  VisitingFacultyRateSetting,
  VisitingFacultyRateSettingInput,
  VisitingFacultyAppointmentListResponse,
  VisitingFacultyClaimListResponse,
  VisitingFacultyRateSettingListResponse,
  VisitingFacultyCategoryListResponse,
} from "../types/visiting-faculty";

export type {
  VisitingFaculty,
  VisitingFacultyInput,
  VisitingFacultyCategory,
  VisitingFacultyCategoryInput,
  VisitingFacultyAppointment,
  VisitingFacultyAppointmentInput,
  VisitingFacultyQualification,
  VisitingFacultyQualificationInput,
  VisitingFacultyDocument,
  VisitingFacultySubjectAllocation,
  VisitingFacultySubjectAllocationInput,
  VisitingFacultyWorkload,
  VisitingFacultyWorkloadInput,
  VisitingFacultyAttendance,
  VisitingFacultyAttendanceInput,
  VisitingFacultyClaim,
  VisitingFacultyClaimInput,
  VisitingFacultyClaimLine,
  VisitingFacultyClaimLineInput,
  VisitingFacultyRateSetting,
  VisitingFacultyRateSettingInput,
  VisitingFacultyListResponse,
  VisitingFacultyAppointmentListResponse,
  VisitingFacultyClaimListResponse,
  VisitingFacultyRateSettingListResponse,
  VisitingFacultyCategoryListResponse,
} from "../types/visiting-faculty";

export const visitingFacultyService = {
  /* =========================================================
     CATEGORIES
     ========================================================= */
  async listCategories(): Promise<VisitingFacultyCategoryListResponse> {
    return (
      await apiClient.get<VisitingFacultyCategoryListResponse>(
        "/visiting-faculty/categories",
      )
    ).data;
  },
  async createCategory(
    payload: VisitingFacultyCategoryInput,
  ): Promise<VisitingFacultyCategory> {
    return (
      await apiClient.post<VisitingFacultyCategory>(
        "/visiting-faculty/categories",
        payload,
      )
    ).data;
  },
  async updateCategory(
    id: number,
    payload: Partial<VisitingFacultyCategoryInput>,
  ): Promise<VisitingFacultyCategory> {
    return (
      await apiClient.patch<VisitingFacultyCategory>(
        `/visiting-faculty/categories/${id}`,
        payload,
      )
    ).data;
  },
  async deleteCategory(id: number): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(
        `/visiting-faculty/categories/${id}`,
      )
    ).data;
  },

  /* =========================================================
     PROFILES (existing endpoints reused)
     ========================================================= */
  async listProfiles(): Promise<VisitingFaculty[]> {
    return (
      await apiClient.get<{ visiting_faculty: VisitingFaculty[] }>(
        "/visiting-faculty",
      )
    ).data.visiting_faculty;
  },
  async createProfile(payload: VisitingFacultyInput): Promise<VisitingFaculty> {
    return (await apiClient.post<VisitingFaculty>("/visiting-faculty", payload))
      .data;
  },
  async updateProfile(
    id: number,
    payload: Partial<VisitingFacultyInput>,
  ): Promise<VisitingFaculty> {
    return (
      await apiClient.patch<VisitingFaculty>(`/visiting-faculty/${id}`, payload)
    ).data;
  },
  async deactivateProfile(id: number): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(`/visiting-faculty/${id}`)
    ).data;
  },
  async invite(payload: {
    name: string;
    email: string;
    role_code: "visiting_faculty";
    phone?: string;
    designation?: string;
    organisation?: string;
  }): Promise<{ message: string }> {
    return (
      await apiClient.post<{ message: string }>(
        "/external-people/invitations",
        payload,
      )
    ).data;
  },

  /* =========================================================
     APPOINTMENTS
     ========================================================= */
  async listAppointments(params?: {
    status?: string;
    category_id?: number;
    page?: number;
  }): Promise<VisitingFacultyAppointmentListResponse> {
    return (
      await apiClient.get<VisitingFacultyAppointmentListResponse>(
        "/visiting-faculty/appointments",
        { params },
      )
    ).data;
  },
  async createAppointment(
    payload: VisitingFacultyAppointmentInput,
  ): Promise<VisitingFacultyAppointment> {
    return (
      await apiClient.post<VisitingFacultyAppointment>(
        "/visiting-faculty/appointments",
        payload,
      )
    ).data;
  },
  async updateAppointment(
    id: number,
    payload: Partial<VisitingFacultyAppointmentInput>,
  ): Promise<VisitingFacultyAppointment> {
    return (
      await apiClient.patch<VisitingFacultyAppointment>(
        `/visiting-faculty/appointments/${id}`,
        payload,
      )
    ).data;
  },
  async approveAppointment(id: number): Promise<VisitingFacultyAppointment> {
    return (
      await apiClient.post<VisitingFacultyAppointment>(
        `/visiting-faculty/appointments/${id}/approve`,
      )
    ).data;
  },
  async deactivateAppointment(id: number): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(
        `/visiting-faculty/appointments/${id}`,
      )
    ).data;
  },

  /* =========================================================
     QUALIFICATIONS
     ========================================================= */
  async listQualifications(
    personId: number,
  ): Promise<VisitingFacultyQualification[]> {
    return (
      await apiClient.get<{ qualifications: VisitingFacultyQualification[] }>(
        `/visiting-faculty/${personId}/qualifications`,
      )
    ).data.qualifications;
  },
  async createQualification(
    personId: number,
    payload: VisitingFacultyQualificationInput,
  ): Promise<VisitingFacultyQualification> {
    return (
      await apiClient.post<VisitingFacultyQualification>(
        `/visiting-faculty/${personId}/qualifications`,
        payload,
      )
    ).data;
  },
  async updateQualification(
    personId: number,
    qualificationId: number,
    payload: Partial<VisitingFacultyQualificationInput>,
  ): Promise<VisitingFacultyQualification> {
    return (
      await apiClient.patch<VisitingFacultyQualification>(
        `/visiting-faculty/${personId}/qualifications/${qualificationId}`,
        payload,
      )
    ).data;
  },
  async removeQualification(
    personId: number,
    qualificationId: number,
  ): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(
        `/visiting-faculty/${personId}/qualifications/${qualificationId}`,
      )
    ).data;
  },

  /* =========================================================
     DOCUMENTS
     ========================================================= */
  async listDocuments(personId: number): Promise<VisitingFacultyDocument[]> {
    return (
      await apiClient.get<{ documents: VisitingFacultyDocument[] }>(
        `/visiting-faculty/${personId}/documents`,
      )
    ).data.documents;
  },
  async uploadDocument(payload: {
    external_person_id: number;
    appointment_id?: number | null;
    document_type: string;
    file: File;
  }): Promise<VisitingFacultyDocument> {
    const form = new FormData();
    form.append("external_person_id", String(payload.external_person_id));
    if (payload.appointment_id != null)
      form.append("appointment_id", String(payload.appointment_id));
    form.append("document_type", payload.document_type);
    form.append("file", payload.file);
    return (
      await apiClient.post<VisitingFacultyDocument>(
        "/visiting-faculty/documents",
        form,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      )
    ).data;
  },
  async verifyDocument(
    id: number,
    payload: { status: "verified" | "rejected"; verification_note?: string },
  ): Promise<VisitingFacultyDocument> {
    return (
      await apiClient.patch<VisitingFacultyDocument>(
        `/visiting-faculty/documents/${id}/verify`,
        payload,
      )
    ).data;
  },
  async downloadDocument(id: number): Promise<Blob> {
    const response = await apiClient.get(
      `/visiting-faculty/documents/${id}/download`,
      { responseType: "blob" },
    );
    return response.data as Blob;
  },

  /* =========================================================
     SUBJECT ALLOCATIONS
     ========================================================= */
  async listSubjectAllocations(
    appointmentId: number,
  ): Promise<VisitingFacultySubjectAllocation[]> {
    return (
      await apiClient.get<{ allocations: VisitingFacultySubjectAllocation[] }>(
        `/visiting-faculty/appointments/${appointmentId}/subject-allocations`,
      )
    ).data.allocations;
  },
  async createSubjectAllocation(
    appointmentId: number,
    payload: VisitingFacultySubjectAllocationInput,
  ): Promise<VisitingFacultySubjectAllocation> {
    return (
      await apiClient.post<VisitingFacultySubjectAllocation>(
        `/visiting-faculty/appointments/${appointmentId}/subject-allocations`,
        payload,
      )
    ).data;
  },
  async updateSubjectAllocation(
    appointmentId: number,
    allocationId: number,
    payload: Partial<VisitingFacultySubjectAllocationInput>,
  ): Promise<VisitingFacultySubjectAllocation> {
    return (
      await apiClient.patch<VisitingFacultySubjectAllocation>(
        `/visiting-faculty/appointments/${appointmentId}/subject-allocations/${allocationId}`,
        payload,
      )
    ).data;
  },
  async deleteSubjectAllocation(
    appointmentId: number,
    allocationId: number,
  ): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(
        `/visiting-faculty/appointments/${appointmentId}/subject-allocations/${allocationId}`,
      )
    ).data;
  },

  /* =========================================================
     WORKLOAD
     ========================================================= */
  async listWorkload(
    appointmentId: number,
  ): Promise<VisitingFacultyWorkload[]> {
    return (
      await apiClient.get<{ workload: VisitingFacultyWorkload[] }>(
        `/visiting-faculty/appointments/${appointmentId}/workload`,
      )
    ).data.workload;
  },
  async createWorkload(
    appointmentId: number,
    payload: VisitingFacultyWorkloadInput,
  ): Promise<VisitingFacultyWorkload> {
    return (
      await apiClient.post<VisitingFacultyWorkload>(
        `/visiting-faculty/appointments/${appointmentId}/workload`,
        payload,
      )
    ).data;
  },
  async updateWorkload(
    appointmentId: number,
    workloadId: number,
    payload: Partial<VisitingFacultyWorkloadInput>,
  ): Promise<VisitingFacultyWorkload> {
    return (
      await apiClient.patch<VisitingFacultyWorkload>(
        `/visiting-faculty/appointments/${appointmentId}/workload/${workloadId}`,
        payload,
      )
    ).data;
  },
  async deleteWorkload(
    appointmentId: number,
    workloadId: number,
  ): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(
        `/visiting-faculty/appointments/${appointmentId}/workload/${workloadId}`,
      )
    ).data;
  },

  /* =========================================================
     ATTENDANCE
     ========================================================= */
  async listAttendance(
    appointmentId: number,
  ): Promise<VisitingFacultyAttendance[]> {
    return (
      await apiClient.get<{ attendance: VisitingFacultyAttendance[] }>(
        `/visiting-faculty/appointments/${appointmentId}/attendance`,
      )
    ).data.attendance;
  },
  async createAttendance(
    appointmentId: number,
    payload: VisitingFacultyAttendanceInput,
  ): Promise<VisitingFacultyAttendance> {
    return (
      await apiClient.post<VisitingFacultyAttendance>(
        `/visiting-faculty/appointments/${appointmentId}/attendance`,
        payload,
      )
    ).data;
  },
  async updateAttendance(
    appointmentId: number,
    attendanceId: number,
    payload: Partial<VisitingFacultyAttendanceInput>,
  ): Promise<VisitingFacultyAttendance> {
    return (
      await apiClient.patch<VisitingFacultyAttendance>(
        `/visiting-faculty/appointments/${appointmentId}/attendance/${attendanceId}`,
        payload,
      )
    ).data;
  },
  async deleteAttendance(
    appointmentId: number,
    attendanceId: number,
  ): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(
        `/visiting-faculty/appointments/${appointmentId}/attendance/${attendanceId}`,
      )
    ).data;
  },

  /* =========================================================
     CLAIMS / REMUNERATION
     ========================================================= */
  async listClaims(params?: {
    status?: string;
    page?: number;
  }): Promise<VisitingFacultyClaimListResponse> {
    return (
      await apiClient.get<VisitingFacultyClaimListResponse>(
        "/visiting-faculty/claims",
        { params },
      )
    ).data;
  },
  async createClaim(
    payload: VisitingFacultyClaimInput,
  ): Promise<VisitingFacultyClaim> {
    return (
      await apiClient.post<VisitingFacultyClaim>(
        "/visiting-faculty/claims",
        payload,
      )
    ).data;
  },
  async getClaim(id: number): Promise<VisitingFacultyClaim> {
    return (
      await apiClient.get<{ claim: VisitingFacultyClaim }>(
        `/visiting-faculty/claims/${id}`,
      )
    ).data.claim;
  },
  async submitClaim(id: number): Promise<VisitingFacultyClaim> {
    return (
      await apiClient.post<VisitingFacultyClaim>(
        `/visiting-faculty/claims/${id}/submit`,
      )
    ).data;
  },
  async verifyClaim(
    id: number,
    payload: { status: "verified" | "rejected"; verification_note?: string },
  ): Promise<VisitingFacultyClaim> {
    return (
      await apiClient.post<VisitingFacultyClaim>(
        `/visiting-faculty/claims/${id}/verify`,
        payload,
      )
    ).data;
  },
  async approveClaim(id: number): Promise<VisitingFacultyClaim> {
    return (
      await apiClient.post<VisitingFacultyClaim>(
        `/visiting-faculty/claims/${id}/approve`,
      )
    ).data;
  },
  async createClaimLine(
    claimId: number,
    payload: VisitingFacultyClaimLineInput,
  ): Promise<VisitingFacultyClaimLine> {
    return (
      await apiClient.post<VisitingFacultyClaimLine>(
        `/visiting-faculty/claims/${claimId}/lines`,
        payload,
      )
    ).data;
  },

  /* =========================================================
     RATE SETTINGS
     ========================================================= */
  async listRateSettings(): Promise<VisitingFacultyRateSettingListResponse> {
    return (
      await apiClient.get<VisitingFacultyRateSettingListResponse>(
        "/visiting-faculty/rate-settings",
      )
    ).data;
  },
  async createRateSetting(
    payload: VisitingFacultyRateSettingInput,
  ): Promise<VisitingFacultyRateSetting> {
    return (
      await apiClient.post<VisitingFacultyRateSetting>(
        "/visiting-faculty/rate-settings",
        payload,
      )
    ).data;
  },
  async updateRateSetting(
    id: number,
    payload: Partial<VisitingFacultyRateSettingInput>,
  ): Promise<VisitingFacultyRateSetting> {
    return (
      await apiClient.patch<VisitingFacultyRateSetting>(
        `/visiting-faculty/rate-settings/${id}`,
        payload,
      )
    ).data;
  },
  async deleteRateSetting(id: number): Promise<{ message: string }> {
    return (
      await apiClient.delete<{ message: string }>(
        `/visiting-faculty/rate-settings/${id}`,
      )
    ).data;
  },
};
