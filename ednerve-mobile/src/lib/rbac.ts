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