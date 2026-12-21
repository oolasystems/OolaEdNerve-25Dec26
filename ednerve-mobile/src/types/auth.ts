
/* ======================================================
   API RESPONSE TYPES
====================================================== */

export type ApiResponse<T> = {
  data?: T;
  message?: string;
  status?: number;
};

/**
 * Role names returned by the API.
 * Open-ended to support future server-managed roles.
 */
export type RoleName =
  | "superadmin"
  | "institution_admin"
  | "department_head"
  | "faculty"
  | "student"
  | "parent"
  | "accountant"
  | (string & {});

export interface AuthRole {
  id: number;
  code: RoleName;
  name: string;
}

/* ======================================================
   USER TYPES
====================================================== */

export interface InstitutionSummary {
  id: number;
  code: string;
  name: string;
  institution_type?: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  status?: string;
}

export interface AuthUser {
  id: number;
  account_type: "institution" | "platform";
  institution_id: number | null;
  name: string;
  email: string;
  phone?: string | null;
  status: string;
  last_login_at?: string | null;
  institution?: InstitutionSummary | null;
  active_role_assignments?: {
    id: number;
    role_id: number;
    academic_unit_id: number | null;
    role?: AuthRole | null;
  }[];
  permissions?: string[];
  student_profile?: {
    registration_number: string | null;
    enrollment_status: string;
    programme: { id: number; code: string; name: string } | null;
    academic_session: { id: number; code: string; name: string } | null;
  } | null;
}

/* ======================================================
   LOGIN
====================================================== */

export interface LoginRequest {
  email: string;
  password: string;
  device_name?: string;
}

export interface LoginResponse {
  message?: string;
  token?: string;
  token_type?: string;
  user?: AuthUser;
  mfa_required?: boolean;
  mfa_token?: string;
  next_step?: string;
}

/* ======================================================
   MFA CHALLENGE
====================================================== */

export interface MfaChallengeRequest {
  mfa_token: string;
  code: string;
}

export interface MfaChallengeResponse {
  message: string;
  token?: string;
  user?: AuthUser;
  next_step?: string;
}

/* ======================================================
   CURRENT USER
====================================================== */

export interface CurrentUserResponse {
  user: AuthUser;
}

/* ======================================================
   LOGOUT
====================================================== */

export interface LogoutResponse {
  message: string;
}


export type LoginApiResponse = ApiResponse<LoginResponse>;
export type UserApiResponse = ApiResponse<CurrentUserResponse>;
export type LogoutApiResponse = ApiResponse<LogoutResponse>;
