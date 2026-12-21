/**
 * Frontend RBAC helpers (defense-in-depth only).
 *
 * The backend (Laravel policies / middleware) is the source of truth for
 * authorization and institution isolation. These helpers only decide which
 * navigation entries and actions the UI exposes.
 *
 * Permission subjects:
 * - platform accounts retain platform-workspace visibility; platform API
 *   middleware remains authoritative.
 * - institution accounts use effective permission codes resolved by the API
 *   from active role assignments. The backend remains authoritative.
 */

import type { AuthUser } from "../types/auth";
import type { AccountType } from "../../config/navigation/navigation.types";

export interface RbacSubject {
  accountType: AccountType | null;
  /** Effective permission codes returned by the authenticated API. */
  permissions?: string[];
}

/** Role codes used by this client. */
export const INSTITUTION_ADMIN_ROLE = "institution_admin";
export const INSTITUTION_FACULTY_ROLES = ["faculty", "hod", "dean"] as const;
export const INSTITUTION_REGISTRAR_ROLE = "registrar";
export const INSTITUTION_EXAM_OFFICER_ROLE = "examination_officer";

export function isInstitutionAdminRoleCode(code: string | null | undefined): boolean {
  return code === INSTITUTION_ADMIN_ROLE;
}

export function hasInstitutionRole(
  user: AuthUser | null,
  roleCode: string
): boolean {
  if (!user?.active_role_assignments) return false;
  return user.active_role_assignments.some(
    (assignment) =>
      assignment.role?.code === roleCode &&
      (assignment.status === undefined || assignment.status === "active")
  );
}

export function isStudentOnly(user: AuthUser | null): boolean {
  const assignments = user?.active_role_assignments?.filter(
    (assignment) => assignment.status === undefined || assignment.status === "active"
  ) ?? [];
  const roleCodes = assignments.map((assignment) => assignment.role?.code).filter(Boolean);
  return roleCodes.includes("student") && roleCodes.every((code) => code === "student");
}

export function isInstitutionAdmin(user: AuthUser | null): boolean {
  return Boolean(
    user &&
      user.account_type === "institution" &&
      user.institution_id !== null &&
      hasInstitutionRole(user, INSTITUTION_ADMIN_ROLE)
  );
}

/** True for faculty-capacity staff (faculty / HOD / dean). */
export function isFacultyLike(user: AuthUser | null): boolean {
  return Boolean(
    user &&
      user.account_type === "institution" &&
      user.institution_id !== null &&
      INSTITUTION_FACULTY_ROLES.some((code) => hasInstitutionRole(user, code))
  );
}

/** True for examination officers (the examination lifecycle role). */
export function isExamOfficer(user: AuthUser | null): boolean {
  return Boolean(
    user &&
      user.account_type === "institution" &&
      user.institution_id !== null &&
      hasInstitutionRole(user, INSTITUTION_EXAM_OFFICER_ROLE)
  );
}

/** True when the user is an institution member (any role). Backend gates activation. */
export function isInstitutionMember(user: AuthUser | null): boolean {
  return Boolean(
    user && user.account_type === "institution" && user.institution_id !== null
  );
}

function institutionGrants(user: AuthUser): string[] {
  // The API resolves active role assignments and permission mappings.
  // The client must not independently invent or broaden grants.
  return Array.isArray(user.permissions) ? user.permissions : [];
}


/** Platform console = platform-admin workspace. */
export function isPlatformAdmin(user: AuthUser | null): boolean {
  return Boolean(
    user && user.account_type === "platform" && user.institution_id === null
  );
}

export function toRbacSubject(user: AuthUser | null): RbacSubject {
  if (!user) {
    return { accountType: null, permissions: undefined };
  }

  if (user.account_type === "institution") {
    return {
      accountType: "institution",
      permissions: institutionGrants(user),
    };
  }

  // Platform: catalogue is not surfaced client-side; backend enforces authorization.
  return { accountType: user.account_type, permissions: undefined };
}

export function hasAccountType(
  subject: RbacSubject,
  allowed: AccountType[]
): boolean {
  return Boolean(subject.accountType && allowed.includes(subject.accountType));
}

export function hasPermissions(
  subject: RbacSubject,
  required: string[] | undefined
): boolean {
  if (!required || required.length === 0) return true;
  if (!subject.permissions) return false;
  return required.every((permission) => subject.permissions!.includes(permission));
}

/** Can this subject see this nav item/area? */
export function canAccess(
  subject: RbacSubject,
  allowedAccountTypes: AccountType[],
  permissions?: string[]
): boolean {
  return (
    hasAccountType(subject, allowedAccountTypes) &&
    hasPermissions(subject, permissions)
  );
}

/** Client-side visibility only; the API independently enforces this permission. */
export function canViewAdmissionDocuments(user: AuthUser | null): boolean {
  if (!user || user.account_type !== "institution" || user.institution_id === null) {
    return false;
  }
  return hasPermissions(toRbacSubject(user), ["admissions.documents.view"]);
}
