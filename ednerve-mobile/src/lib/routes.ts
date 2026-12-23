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

export const INSTITUTION_ROUTES = [
  "/dashboard",
  "/institution/profile",
  "/institution/security",
  "/academics/units",
  "/academics/sessions",
  "/academics/calendar",
  "/academics/subjects",
  "/academics/programmes",
  "/academics/syllabi",
  "/academics/elective-groups",
  "/academics/sections",
  "/academics/subject-registrations",
  "/academics/faculty-workload",
  "/academics/lesson-plans",
  "/finance/structures",
  "/finance/ledger",
  "/finance/receipts",
  "/finance/accounting",
  "/finance/budgets",
  "/finance/procurement",
  "/finance/inventory",
  "/finance/gst",
  "/users",
  "/users/students",
  "/users/mentoring",
  "/access/roles",
  "/access/assignments",
  "/access/security",
  "/admissions/overview",
  "/admissions/intakes",
  "/admissions/applications",
  "/admissions/merit",
  "/examinations",
  "/examinations/schemes",
  "/examinations/ordinances",
  "/examinations/bank",
  "/examinations/paper-templates",
  "/examinations/papers",
  "/examinations/duty-roster",
  "/examinations/my-duties",
  "/examinations/hall-tickets",
  "/examinations/marks",
  "/examinations/results",
  "/examinations/credentials",
  "/notifications",
  "/notifications/preferences",
  "/notifications/templates",
  "/notifications/deliveries",
] as const;

export const PLATFORM_ROUTES = [
  "/platform/dashboard",
  "/platform/institutions",
  "/platform/users",
  "/platform/security",
  "/platform/notifications",
  "/platform/access/permissions",
  "/platform/access/roles",
  "/platform/access/assignments",
  "/platform/configuration/academic",
  "/platform/configuration/system",
  "/platform/administration/audit-logs",
  "/platform/administration/system-health",
] as const;

export type StudentRoute = (typeof STUDENT_ROUTES)[number];
export type InstitutionRoute = (typeof INSTITUTION_ROUTES)[number];
export type PlatformRoute = (typeof PLATFORM_ROUTES)[number];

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

export function isInstitutionRoute(pathname: string): boolean {
  const normalized = normalizeRoute(pathname);

  return (INSTITUTION_ROUTES as readonly string[]).some(
    (route) =>
      normalized === route || normalized.startsWith(`${route}/`),
  );
}

export function isPlatformRoute(pathname: string): boolean {
  const normalized = normalizeRoute(pathname);

  return (PLATFORM_ROUTES as readonly string[]).some(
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

  const role = getActiveRoleCode(user);

  switch (role) {
    case ROLES.STUDENT:
      return isStudentRoute(pathname);
    case ROLES.INSTITUTION_ADMIN:
    case ROLES.DEPARTMENT_HEAD:
    case ROLES.FACULTY:
    case ROLES.ACCOUNTANT:
      return isInstitutionRoute(pathname);
    case ROLES.SUPER_ADMIN:
      return isPlatformRoute(pathname) || isInstitutionRoute(pathname);
    default:
      return false;
  }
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
