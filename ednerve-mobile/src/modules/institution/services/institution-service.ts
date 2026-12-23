
import api from "@/config/api";

/* ======================================================
   INSTITUTION ADMIN API TYPES
   Shapes mirror Laravel institution-scoped controllers.
   These types are intentionally generic so they can be
   reused by department_head, faculty, and accountant
   roles that share the same institution-scoped endpoints.
   ====================================================== */

export type InstitutionProfile = {
  id: number;
  code: string;
  name: string;
  institution_type?: string | null;
  slug?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  status?: string;
  address_line?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  applicant_portal_origin?: string | null;
  applicant_portal_entry_path?: string | null;
};

export type UpdateInstitutionProfileInput = {
  name?: string;
  code?: string;
  address_line?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
};

export type InstitutionUser = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  account_type: string;
  role?: { id: number; code: string; name: string } | null;
  institution_id: number;
  last_login_at?: string | null;
  created_at: string;
};

export type ListUsersQuery = {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  role_code?: string;
};

export type UsersPage = {
  data: InstitutionUser[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type CreateUserInput = {
  name: string;
  email: string;
  phone?: string | null;
  password: string;
  role_id: number;
};

export type UpdateUserInput = {
  name?: string;
  email?: string;
  phone?: string | null;
  status?: string;
  role_id?: number;
};

export type InstitutionRole = {
  id: number;
  code: string;
  name: string;
  description?: string | null;
};

export type RoleAssignment = {
  id: number;
  user_id: number;
  role_id: number;
  academic_unit_id?: number | null;
  user?: InstitutionUser;
  role?: InstitutionRole;
  created_at: string;
};

export type CreateRoleAssignmentInput = {
  user_id: number;
  role_id: number;
  academic_unit_id?: number | null;
};

export type SecurityAlert = {
  id: number;
  alert_type: string;
  severity: string;
  title: string;
  message: string;
  occurred_at: string;
  acknowledged_at: string | null;
  acknowledged_by: number | null;
  metadata?: Record<string, unknown> | null;
};

export type MfaStatus = {
  enrolled: boolean;
  recovery_codes?: string[];
};

export type MfaEnrolResponse = {
  token: string;
  secret: string;
  qr_code?: string;
};

export type MfaConfirmInput = {
  token: string;
  code: string;
};

export type AuthToken = {
  id: number;
  name?: string | null;
  last_used_at?: string | null;
  expires_at?: string | null;
  created_at: string;
};

export type InstitutionStudent = {
  id: number;
  user_id: number;
  registration_number: string | null;
  enrollment_status: string;
  programme_id: number | null;
  academic_section_id: number | null;
  user?: { id: number; name: string; email: string; phone: string | null; status: string } | null;
  programme?: { id: number; code: string; name: string } | null;
  academic_section?: { id: number; code: string; name: string } | null;
  created_at: string;
};

export type InstitutionStudentInput = {
  enrollment_status?: string;
  programme_id?: number | null;
  academic_section_id?: number | null;
};

export type MentoringAssignment = {
  id: number;
  mentor_id: number;
  student_id: number;
  mentor?: { id: number; name: string } | null;
  student?: { id: number; name: string; registration_number: string | null } | null;
  assigned_at?: string;
};

export type MentoringOptions = {
  mentors: { id: number; name: string }[];
  students: { id: number; name: string; registration_number: string | null }[];
};

export type AssignMentorInput = {
  mentor_id: number;
  student_id: number;
};

export type MentoringReport = {
  id: number;
  mentor_id?: number;
  mentor_name?: string;
  student_count?: number;
  summary?: string;
};

export type MentoringIntervention = {
  id: number;
  student_id: number;
  mentor_id?: number;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
};

export type SaveInterventionInput = {
  student_id: number;
  title: string;
  description?: string | null;
  status?: string;
};

/* ======================================================
   INSTITUTION SERVICE
   Reusable across institution_admin, department_head,
   faculty, and accountant roles (permission-gated by API).
   ====================================================== */

class InstitutionService {
  /* ----------------------------------------------------
     INSTITUTION PROFILE
     GET /institution
     PATCH /institution
     ---------------------------------------------------- */

  async getProfile(): Promise<InstitutionProfile> {
    const { data } = await api.get<{ institution: InstitutionProfile }>(
      "/institution",
    );
    return data.institution;
  }

  async updateProfile(input: UpdateInstitutionProfileInput) {
    const { data } = await api.patch<{ institution: InstitutionProfile }>(
      "/institution",
      input,
    );
    return data.institution;
  }

  /* ----------------------------------------------------
     USERS
     GET /users
     POST /users
     GET /users/{id}
     PATCH /users/{id}
     DELETE /users/{id}
     ---------------------------------------------------- */

  async listUsers(query: ListUsersQuery = {}): Promise<UsersPage> {
    const { data } = await api.get<UsersPage>("/users", { params: query });
    return data;
  }

  async getUser(id: number): Promise<InstitutionUser> {
    const { data } = await api.get<{ user: InstitutionUser }>(
      `/users/${id}`,
    );
    return data.user;
  }

  async createUser(input: CreateUserInput): Promise<InstitutionUser> {
    const { data } = await api.post<{ user: InstitutionUser }>(
      "/users",
      input,
    );
    return data.user;
  }

  async updateUser(id: number, input: UpdateUserInput): Promise<InstitutionUser> {
    const { data } = await api.patch<{ user: InstitutionUser }>(
      `/users/${id}`,
      input,
    );
    return data.user;
  }

  async deleteUser(id: number): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(`/users/${id}`);
    return data;
  }

  /* ----------------------------------------------------
     ROLES
     GET /roles
     GET /roles/{role}
     ---------------------------------------------------- */

  async listRoles(): Promise<InstitutionRole[]> {
    const { data } = await api.get<{ roles: InstitutionRole[] }>("/roles");
    return data.roles;
  }

  async getRole(roleId: number): Promise<InstitutionRole> {
    const { data } = await api.get<{ role: InstitutionRole }>(
      `/roles/${roleId}`,
    );
    return data.role;
  }

  /* ----------------------------------------------------
     ROLE ASSIGNMENTS
     GET /role-assignments
     POST /role-assignments
     PATCH /role-assignments/{id}
     DELETE /role-assignments/{id}
     ---------------------------------------------------- */

  async listRoleAssignments(): Promise<RoleAssignment[]> {
    const { data } = await api.get<unknown>("/role-assignments");
    const raw = Array.isArray(data) ? data : (data as Record<string, unknown>)?.role_assignments ?? (data as Record<string, unknown>)?.data ?? [];
    return raw as RoleAssignment[];
  }

  async createRoleAssignment(
    input: CreateRoleAssignmentInput,
  ): Promise<RoleAssignment> {
    const { data } = await api.post<{ assignment: RoleAssignment }>(
      "/role-assignments",
      input,
    );
    return data.assignment;
  }

  async updateRoleAssignment(
    id: number,
    input: Partial<CreateRoleAssignmentInput>,
  ): Promise<RoleAssignment> {
    const { data } = await api.patch<{ assignment: RoleAssignment }>(
      `/role-assignments/${id}`,
      input,
    );
    return data.assignment;
  }

  async deleteRoleAssignment(id: number): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(
      `/role-assignments/${id}`,
    );
    return data;
  }

  /* ----------------------------------------------------
     MFA / SECURITY (current user)
     POST /auth/mfa/status
     POST /auth/mfa/enrol
     POST /auth/mfa/confirm
     POST /auth/mfa/disable
     POST /auth/mfa/regenerate-recovery-codes
     GET /auth/tokens
     DELETE /auth/tokens/{id}
     DELETE /auth/tokens
     ---------------------------------------------------- */

  async getMfaStatus(): Promise<MfaStatus> {
    const { data } = await api.post<{ enrolled: boolean; recovery_codes?: string[] }>("/auth/mfa/status");
    return data;
  }

  async enrolMfa(): Promise<MfaEnrolResponse> {
    const { data } = await api.post<{ token: string; secret: string; qr_code?: string }>("/auth/mfa/enrol");
    return data;
  }

  async confirmMfa(input: MfaConfirmInput): Promise<{ recovery_codes: string[] }> {
    const { data } = await api.post<{ recovery_codes: string[] }>("/auth/mfa/confirm", input);
    return data;
  }

  async disableMfa(): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>("/auth/mfa/disable");
    return data;
  }

  async regenerateRecoveryCodes(): Promise<{ recovery_codes: string[] }> {
    const { data } = await api.post<{ recovery_codes: string[] }>("/auth/mfa/regenerate-recovery-codes");
    return data;
  }

  async listAuthTokens(): Promise<AuthToken[]> {
    const { data } = await api.get<{ tokens: AuthToken[] }>("/auth/tokens");
    return data.tokens;
  }

  async revokeAuthToken(id: number): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(`/auth/tokens/${id}`);
    return data;
  }

  async revokeAllAuthTokens(): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>("/auth/tokens");
    return data;
  }

/* ----------------------------------------------------
     SECURITY ALERTS
     GET /security/alerts
     PATCH /security/alerts/{id}/ack
     ---------------------------------------------------- */

  async listSecurityAlerts(): Promise<SecurityAlert[]> {
    const { data } = await api.get<{ alerts: SecurityAlert[] }>(
      "/security/alerts",
    );
    return data.alerts;
  }

  async acknowledgeSecurityAlert(id: number): Promise<SecurityAlert> {
    const { data } = await api.patch<{ alert: SecurityAlert }>(
      `/security/alerts/${id}/ack`,
    );
    return data.alert;
  }

  /* ----------------------------------------------------
     STUDENTS (institution admin)
     GET /students
     GET /students/{id}
     PATCH /students/{id}
     PATCH /students/{id}/status
     ---------------------------------------------------- */

  async listStudents(query: { page?: number; per_page?: number; search?: string } = {}): Promise<{ data: InstitutionStudent[]; current_page: number; last_page: number; total: number }> {
    const { data } = await api.get<{ data: InstitutionStudent[]; current_page: number; last_page: number; total: number }>("/students", { params: query });
    return data;
  }

  async getStudent(id: number): Promise<InstitutionStudent> {
    const { data } = await api.get<{ student: InstitutionStudent } | InstitutionStudent>(`/students/${id}`);
    if ((data as { student?: InstitutionStudent }).student) {
      return (data as { student: InstitutionStudent }).student;
    }
    return data as InstitutionStudent;
  }

  async updateStudent(id: number, input: Partial<InstitutionStudentInput>): Promise<InstitutionStudent> {
    const { data } = await api.patch<{ student: InstitutionStudent } | InstitutionStudent>(`/students/${id}`, input);
    if ((data as { student?: InstitutionStudent }).student) {
      return (data as { student: InstitutionStudent }).student;
    }
    return data as InstitutionStudent;
  }

  async updateStudentStatus(id: number, status: string): Promise<InstitutionStudent> {
    const { data } = await api.patch<{ student: InstitutionStudent } | InstitutionStudent>(`/students/${id}/status`, { status });
    if ((data as { student?: InstitutionStudent }).student) {
      return (data as { student: InstitutionStudent }).student;
    }
    return data as InstitutionStudent;
  }

  /* ----------------------------------------------------
     MENTORING (institution admin)
     GET /mentoring/assignments
     GET /mentoring/options
     POST /mentoring/assignments
     GET /mentoring/reports
     GET /mentoring/interventions
     POST /mentoring/interventions
     PATCH /mentoring/interventions/{id}
     GET /students/{id}/guardians
     POST /students/{id}/guardians
     GET /students/{id}/mentoring-records
     POST /students/{id}/mentoring-records
     ---------------------------------------------------- */

  async listMentoringAssignments(): Promise<MentoringAssignment[]> {
    const { data } = await api.get<{ assignments: MentoringAssignment[] } | MentoringAssignment[]>("/mentoring/assignments");
    const raw = Array.isArray(data) ? data : (data as { assignments?: MentoringAssignment[] }).assignments ?? [];
    return raw;
  }

  async getMentoringOptions(): Promise<MentoringOptions> {
    const { data } = await api.get<MentoringOptions>("/mentoring/options");
    return data;
  }

  async assignMentor(input: AssignMentorInput): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>("/mentoring/assignments", input);
    return data;
  }

  async getMentoringReports(): Promise<MentoringReport[]> {
    const { data } = await api.get<{ reports: MentoringReport[] } | MentoringReport[]>("/mentoring/reports");
    const raw = Array.isArray(data) ? data : (data as { reports?: MentoringReport[] }).reports ?? [];
    return raw;
  }

  async listMentoringInterventions(): Promise<MentoringIntervention[]> {
    const { data } = await api.get<{ interventions: MentoringIntervention[] } | MentoringIntervention[]>("/mentoring/interventions");
    const raw = Array.isArray(data) ? data : (data as { interventions?: MentoringIntervention[] }).interventions ?? [];
    return raw;
  }

  async saveMentoringIntervention(input: SaveInterventionInput): Promise<MentoringIntervention> {
    const { data } = await api.post<{ intervention: MentoringIntervention } | MentoringIntervention>("/mentoring/interventions", input);
    if ((data as { intervention?: MentoringIntervention }).intervention) {
      return (data as { intervention: MentoringIntervention }).intervention;
    }
    return data as MentoringIntervention;
  }

  async updateMentoringIntervention(id: number, input: Partial<SaveInterventionInput>): Promise<MentoringIntervention> {
    const { data } = await api.patch<{ intervention: MentoringIntervention } | MentoringIntervention>(`/mentoring/interventions/${id}`, input);
    if ((data as { intervention?: MentoringIntervention }).intervention) {
      return (data as { intervention: MentoringIntervention }).intervention;
    }
    return data as MentoringIntervention;
  }
}

export const institutionApi = new InstitutionService();
