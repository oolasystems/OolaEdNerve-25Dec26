import { ROLES, type RoleType } from "@/constants/CONSTANTS";
import { getActiveRoleCode as getRoleCode } from "@/lib/rbac";
import type { AuthUser } from "@/types/auth";

export const ROUTES = {
  splash: "/splash",
  login: "/(auth)/login",
  dashboard: "/dashboard",
  profile: "/profile",
  logout: "/logout",
} as const;

export const STUDENT_ROUTES = [
  "/dashboard",
  "/academics",
  "/attendance",
  "/examinations",
  "/finance",
  "/documents",
  "/profile",
  "/programme",
  "/timetable",
  "/calendar",
  "/leave",
  "/notices",
  "/notifications",
  "/requests",
  "/subject-registration",
] as const;

export type StudentRoute = (typeof STUDENT_ROUTES)[number];

function normalizeRoute(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export function isStudentRoute(pathname: string): boolean {
  const normalized = normalizeRoute(pathname);

  return (STUDENT_ROUTES as readonly string[]).some(
    (route) =>
      normalized === route || normalized.startsWith(`${route}/`),
  );
}

export function getActiveRoleCode(
  user: AuthUser | null | undefined,
): RoleType | null {
  return getRoleCode(user);
}

export function canAccessRoute(
  user: AuthUser | null | undefined,
  pathname: string,
): boolean {
  if (!user) {
    return false;
  }

  if (pathname === ROUTES.dashboard) {
    return true;
  }

  if (getActiveRoleCode(user) === ROLES.STUDENT) {
    return isStudentRoute(pathname);
  }

  return false;
}

export function getPostAuthRoute(
  user: AuthUser,
  nextStep?: string | null,
): string {
  if (
    nextStep === "create_profile" ||
    nextStep === "complete_profile"
  ) {
    return getActiveRoleCode(user) === ROLES.STUDENT
      ? ROUTES.profile
      : ROUTES.dashboard;
  }

  return ROUTES.dashboard;
}