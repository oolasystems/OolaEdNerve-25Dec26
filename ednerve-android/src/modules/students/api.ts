import apiClient from "../../shared/lib/api-client";

import type { PaginatedResponse } from "../../shared/types/api";

export type EnrollmentStatus =
  | "current"
  | "leave"
  | "withheld"
  | "graduated"
  | "terminated";

export interface StudentProgrammeRef {
  id: number;
  code: string;
  name: string;
  level?: string;
  duration_semesters?: number;
}

export interface StudentSessionRef {
  id: number;
  code: string;
  name: string;
}

export interface StudentUserRef {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  last_login_at?: string | null;
}

export interface StudentProfile {
  id: number;
  institution_id: number;
  application_number?: string | null;
  registration_number?: string | null;
  programme_id?: number | null;
  academic_session_id?: number | null;
  academic_section_id?: number | null;
  enrollment_status: EnrollmentStatus;
  admitted_on?: string | null;
  left_on?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  dob?: string | null;
  gender?: string | null;
  nationality?: string | null;
  category?: string | null;
  guardian_name?: string | null;
  guardian_relation?: string | null;
  guardian_phone?: string | null;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  remarks?: string | null;
  user?: StudentUserRef | null;
  programme?: StudentProgrammeRef | null;
  academic_session?: StudentSessionRef | null;
  academic_section?: { id: number; code: string; name: string; semester?: number; academic_session_id?: number } | null;
  created_at?: string;
  updated_at?: string;
}

// Enrollment is performed through Admissions > Enroll; no profile fields are accepted here.
export type CreateStudentProfilePayload = Record<string, never>;

export interface UpdateStudentProfilePayload {
  programme_id?: number | null;
  academic_session_id?: number | null;
  enrollment_status?: EnrollmentStatus;
  admitted_on?: string | null;
  left_on?: string | null;
  father_name?: string | null;
  mother_name?: string | null;
  dob?: string | null;
  gender?: string | null;
  nationality?: string | null;
  category?: string | null;
  guardian_name?: string | null;
  guardian_relation?: string | null;
  guardian_phone?: string | null;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  pin_code?: string | null;
  remarks?: string | null;
}

export interface UpdateStudentStatusPayload {
  enrollment_status: EnrollmentStatus;
  left_on?: string | null;
  remarks?: string | null;
}


export interface StudentRegistrationRecord {
  id: number;
  semester: number | null;
  status: "registered" | "dropped" | "completed" | string;
  registered_at: string | null;
  session_code: string;
  session_name: string;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  subject_credits: string | number | null;
  credit_override: string | number | null;
  requirement_type: string;
  elective_group_name: string | null;
}

export interface StudentAttendanceSubject {
  semester: number;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  total_classes: number;
  attended_classes: number;
  absent_classes: number;
  attendance_percentage: number;
}

export interface StudentPublishedResult {
  id: number;
  exam_id: number;
  exam_title: string;
  exam_kind: string;
  semester: number;
  session: string | null;
  published_at: string | null;
  obtained: string | number;
  maximum: string | number;
  percentage: string | number;
  grade: string;
  status: "pass" | "fail" | string;
  version: number;
  subject_results: Array<{
    subject_id: number;
    code: string;
    name: string;
    obtained: number;
    max: number;
    percent: number;
    grade: string;
    grade_points?: number;
    credits?: number;
    pass: boolean;
  }>;
}

export interface StudentAcademicRecords {
  student: StudentProfile;
  academic: {
    registrations: StudentRegistrationRecord[];
    total_registered_subjects: number;
    completed_subjects: number;
  };
  attendance: {
    summary: {
      total_classes: number;
      attended_classes: number;
      absent_classes: number;
      attendance_percentage: number | null;
    };
    by_subject: StudentAttendanceSubject[];
    recent: Array<{
      date: string;
      status: "present" | "absent" | "late" | string;
      subject_code: string;
      subject_name: string;
      semester: number;
    }>;
  };
  examinations: {
    published_results: StudentPublishedResult[];
    history: Array<Record<string, unknown>>;
  };
  gpa: {
    available: boolean;
    basis: string;
    cgpa: number | null;
    total_credits: number;
    semesters: Array<{
      semester: number;
      credits: number;
      earned_points: number;
      sgpa: number | null;
      subjects: Array<{
        subject_id: number;
        subject_code: string;
        subject_name: string;
        credits: number;
        grade: string;
        grade_points: number;
        result_status: string;
        computed_at: string | null;
      }>;
    }>;
  };
}

export interface StudentDocument {
  id: number;
  document_type: string;
  original_filename: string;
  file_size_bytes: number;
  verification_status: "pending" | "verified" | "rejected";
  verification_remarks: string | null;
  created_at: string;
}

export interface StudentCertificate {
  id: number;
  certificate_type: string;
  certificate_number: string;
  title: string;
  purpose: string | null;
  issued_on: string | null;
  status: "issued" | "revoked" | "expired";
  download_path: string | null;
}

export interface GetStudentsParams {
  page?: number;
  q?: string;
  programme_id?: number;
  academic_session_id?: number;
  status?: EnrollmentStatus;
  per_page?: number;
}

export type StudentListResponse = PaginatedResponse<StudentProfile>;

export const studentService = {
  async getStudents(
    params?: GetStudentsParams
  ): Promise<StudentListResponse> {
    const response = await apiClient.get<StudentListResponse>("/students", {
      params,
    });
    return response.data;
  },

  async getAcademicRecords(id: number): Promise<StudentAcademicRecords> {
    const response = await apiClient.get<StudentAcademicRecords>(
      `/students/${id}/academic-records`
    );
    return response.data;
  },

  async getStudent(id: number): Promise<{ student: StudentProfile }> {
    const response = await apiClient.get<{ student: StudentProfile }>(
      `/students/${id}`
    );
    return response.data;
  },

  async updateStudent(
    id: number,
    payload: UpdateStudentProfilePayload
  ): Promise<{ message: string; student: StudentProfile }> {
    const response = await apiClient.put(`/students/${id}`, payload);
    return response.data;
  },

  async updateStudentStatus(
    id: number,
    payload: UpdateStudentStatusPayload
  ): Promise<{ message: string; student: StudentProfile }> {
    const response = await apiClient.patch(`/students/${id}/status`, payload);
    return response.data;
  },

  async getDocuments(id: number): Promise<StudentDocument[]> {
    const response = await apiClient.get<{ documents: StudentDocument[] }>(`/students/${id}/documents`);
    return response.data.documents;
  },

  async uploadDocument(id: number, documentType: string, file: File) {
    const payload = new FormData();
    payload.append("document_type", documentType);
    payload.append("file", file);
    return (await apiClient.post(`/students/${id}/documents`, payload)).data;
  },

  async verifyDocument(id: number, documentId: number, status: "verified" | "rejected", remarks?: string) {
    return (await apiClient.patch(`/students/${id}/documents/${documentId}/verification`, {
      verification_status: status,
      verification_remarks: remarks,
    })).data;
  },

  async deleteDocument(id: number, documentId: number) {
    return (await apiClient.delete(`/students/${id}/documents/${documentId}`)).data;
  },

  async downloadArtifact(url: string, filename: string) {
    const response = await apiClient.get(url, { responseType: "blob" });
    const href = URL.createObjectURL(response.data);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(href);
  },

  async getCertificates(id: number): Promise<StudentCertificate[]> {
    const response = await apiClient.get<{ certificates: StudentCertificate[] }>(`/students/${id}/certificates`);
    return response.data.certificates;
  },

  async issueCertificate(id: number, payload: FormData) {
    return (await apiClient.post(`/students/${id}/certificates`, payload)).data;
  },

  async revokeCertificate(id: number, certificateId: number, reason: string) {
    return (await apiClient.patch(`/students/${id}/certificates/${certificateId}/revoke`, { reason })).data;
  },

  async getAuditTrail(id: number): Promise<Array<{ id: number; event: string; description: string | null; created_at: string; actor?: { name?: string } }>> {
    const response = await apiClient.get(`/students/${id}/audit-trail`);
    return response.data.events.data;
  },
};
