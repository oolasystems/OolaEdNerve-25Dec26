
import type { AuthUser } from "@/types/auth";

const PROFILE_ROUTES: Record<string, string> = {
  student: "/student/profile",
  parent: "/parent/profile",
  faculty: "/faculty/profile",
  accountant: "/accountant/profile",
  institution_admin: "/institution-admin/profile",
  department_head: "/department-head/profile",
  superadmin: "/superadmin/profile",
};

export function getPostAuthRoute(
  user: AuthUser,
  nextStep?: string | null,
): string {
  if (
    nextStep === "create_profile" ||
    nextStep === "complete_profile"
  ) {
    const roleName =
      typeof user.active_role_assignments?.[0]?.role?.code === "string"
        ? user.active_role_assignments[0].role.code.toLowerCase()
        : "student";

    return PROFILE_ROUTES[roleName] ?? "/dashboard";
  }

  return "/dashboard";
}
