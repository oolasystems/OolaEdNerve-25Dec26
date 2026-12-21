import type { AuthUser, AuthRoleAssignment } from "@/shared/types/auth";
import type { Programme, Subject, AcademicSession } from "@/shared/types/academic";
import type {
  AdmissionIntake,
  ApplicationRow,
} from "@/shared/types/admission";
import type { ProgrammeQualifyingRoute } from "@/shared/services/admission-service";

export function makeAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 1,
    account_type: "institution",
    institution_id: 10,
    name: "Test Administrator",
    email: "admin@example.edu",
    status: "active",
    permissions: [],
    active_role_assignments: [],
    ...overrides,
  };
}

export function makeAssignment(
  roleCode: string,
  overrides: Partial<AuthRoleAssignment> = {}
): AuthRoleAssignment {
  return {
    id: 1,
    role_id: 1,
    academic_unit_id: null,
    status: "active",
    role: { id: 1, code: roleCode, name: roleCode },
    ...overrides,
  };
}

export function makePlatformUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return makeAuthUser({
    id: 100,
    account_type: "platform",
    institution_id: null,
    name: "Platform Administrator",
    email: "platform@example.com",
    permissions: undefined,
    ...overrides,
  });
}

export function makeInstitutionAdmin(overrides: Partial<AuthUser> = {}): AuthUser {
  return makeAuthUser({
    active_role_assignments: [makeAssignment("institution_admin")],
    permissions: ["institution_users.view", "admissions.eligibility.manage"],
    ...overrides,
  });
}

export function makeProgramme(overrides: Partial<Programme> = {}): Programme {
  return {
    id: 1,
    institution_id: 10,
    academic_unit_id: 1,
    code: "BTCSE",
    name: "B.Tech Computer Science",
    level: "UG",
    duration_semesters: 8,
    status: "active",
    ...overrides,
  };
}

export function makeSubject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: 11,
    institution_id: 10,
    code: "MATH101",
    name: "Mathematics I",
    credits: 4,
    subject_type: "theory",
    subject_category_id: null,
    status: "active",
    ...overrides,
  };
}

export function makeAcademicSession(
  overrides: Partial<AcademicSession> = {}
): AcademicSession {
  return {
    id: 5,
    institution_id: 10,
    code: "2026-27",
    name: "Academic Session 2026-27",
    start_date: "2026-07-01",
    end_date: "2027-06-30",
    is_active: true,
    status: "active",
    ...overrides,
  };
}

export function makeIntake(
  overrides: Partial<AdmissionIntake> = {}
): AdmissionIntake {
  return {
    id: 3,
    name: "BTech CSE 2026 Intake",
    programme: { id: 1, code: "BTCSE", name: "B.Tech Computer Science" },
    session: { id: 5, code: "2026-27", name: "Academic Session 2026-27" },
    open_date: "2026-01-01",
    close_date: "2026-06-30",
    seat_capacity: 120,
    seats_remaining: 100,
    enrolled_count: 20,
    status: "open",
    application_fee: "500.00",
    applications_count: 40,
    admitted_count: 20,
    ...overrides,
  };
}

export function makeApplication(
  overrides: Partial<ApplicationRow> = {}
): ApplicationRow {
  return {
    id: 21,
    institution_id: 10,
    intake_id: 3,
    first_name: "Asha",
    last_name: "Verma",
    dob: "2008-04-12",
    category: "general",
    nationality: "Indian",
    email: "asha@example.com",
    phone: "9876543210",
    application_number: "APP-2026-0001",
    status: "new",
    ...overrides,
  };
}

export function makeQualifyingRoute(
  overrides: Partial<ProgrammeQualifyingRoute> = {}
): ProgrammeQualifyingRoute {
  return {
    id: 1,
    route_code: "HSC-SCI",
    route_name: "Higher Secondary Science",
    qualification_level: "higher_secondary",
    entry_type: "regular",
    stream_or_discipline: "Science",
    minimum_percentage: 50,
    is_active: true,
    subjects: [],
    ...overrides,
  };
}

export function mockAxiosError(
  status: number,
  data: { message?: string; errors?: Record<string, string[]> } = {}
) {
  return {
    isAxiosError: true,
    response: { status, data },
    message: data.message ?? `Request failed with status ${status}`,
  };
}
