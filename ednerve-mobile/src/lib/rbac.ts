import { ROLES, ROLE_LABELS, type RoleType } from "@/constants/CONSTANTS";
import type { AuthUser } from "@/types/auth";

function getRoleCode(role: unknown): string | null {
  if (typeof role === "string") {
    return role.trim().toLowerCase();
  }

  if (role && typeof role === "object" && "code" in role) {
    const code = (role as { code?: unknown }).code;

    return typeof code === "string" ? code.trim().toLowerCase() : null;
  }

  return null;
}

export function getActiveRoleCode(
  user: AuthUser | null | undefined,
): RoleType | null {
  const assignment = user?.active_role_assignments?.[0];
  const code = getRoleCode(assignment?.role);

  return (code as RoleType | null) ?? null;
}

export function getRoleLabel(
  user: AuthUser | null | undefined,
): string {
  const role = getActiveRoleCode(user);

  return role ? ROLE_LABELS[role] ?? role : "Account";
}

export function getUserPermissions(
  user: AuthUser | null | undefined,
): readonly string[] {
  return user?.permissions ?? [];
}

export function hasPermission(
  user: AuthUser | null | undefined,
  permission: string,
): boolean {
  const normalizedPermission = permission.toLowerCase();

  return getUserPermissions(user).some(
    (value) => value.toLowerCase() === normalizedPermission,
  );
}

export function hasAnyPermission(
  user: AuthUser | null | undefined,
  permissions: readonly string[],
): boolean {
  return permissions.some((permission) => hasPermission(user, permission));
}

export function isStudent(
  user: AuthUser | null | undefined,
): boolean {
  return getActiveRoleCode(user) === ROLES.STUDENT;
}

export function isInstitutionAdmin(
  user: AuthUser | null | undefined,
): boolean {
  return getActiveRoleCode(user) === ROLES.INSTITUTION_ADMIN;
}

export function isDepartmentHead(
  user: AuthUser | null | undefined,
): boolean {
  return getActiveRoleCode(user) === ROLES.DEPARTMENT_HEAD;
}

export function isFaculty(
  user: AuthUser | null | undefined,
): boolean {
  return getActiveRoleCode(user) === ROLES.FACULTY;
}

export function isAccountant(
  user: AuthUser | null | undefined,
): boolean {
  return getActiveRoleCode(user) === ROLES.ACCOUNTANT;
}

export function isParent(
  user: AuthUser | null | undefined,
): boolean {
  return getActiveRoleCode(user) === ROLES.PARENT;
}

export function isSuperAdmin(
  user: AuthUser | null | undefined,
): boolean {
  return getActiveRoleCode(user) === ROLES.SUPER_ADMIN;
}

export function isInstitutionRole(role: RoleType | null): boolean {
  if (!role) {
    return false;
  }

  return [
    ROLES.INSTITUTION_ADMIN,
    ROLES.DEPARTMENT_HEAD,
    ROLES.FACULTY,
    ROLES.ACCOUNTANT,
  ].includes(role as "institution_admin" | "department_head" | "faculty" | "accountant");
}

export function isPlatformRole(role: RoleType | null): boolean {
  return role === ROLES.SUPER_ADMIN;
}

export function hasRole(
  user: AuthUser | null | undefined,
  roles: readonly RoleType[],
): boolean {
  const activeRole = getActiveRoleCode(user);

  if (!activeRole) {
    return false;
  }

  return roles.includes(activeRole);
}
