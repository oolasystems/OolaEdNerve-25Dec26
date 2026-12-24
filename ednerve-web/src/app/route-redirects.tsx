import { Navigate } from "react-router-dom";

import { useAuth } from "../contexts/AuthContext";
import LoginPage from "../modules/auth/pages/LoginPage";
import { ROUTE_PATHS } from "./route-paths";
import { isStudentOnly, toRbacSubject, canAccess } from "../shared/lib/rbac";
import type { AuthUser } from "../shared/types/auth";
import { institutionNavigation } from "../config/navigation/institution.navigation";

function SessionLoading() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <p>Restoring your session...</p>
      </div>
    </div>
  );
}

function isSupportedAccount(
  user: {
    account_type: string;
    institution_id: number | null;
  } | null | undefined
): boolean {
  return Boolean(
    user &&
      ((user.account_type === "platform" && user.institution_id === null) ||
        (user.account_type === "institution" &&
          user.institution_id !== null))
  );
}

/** Resolve the first workspace route the authenticated account is allowed to use. */
function landingRoute(user: AuthUser): string {
  if (user.account_type === "platform") return ROUTE_PATHS.platform.dashboard;
  if (user.active_role_assignments?.some((assignment) => assignment.role?.code === "external_examiner" && assignment.status === "active")) return "/external/dashboard";
  if (isStudentOnly(user)) return ROUTE_PATHS.institution.studentDashboard;

  const subject = toRbacSubject(user);
  for (const area of institutionNavigation) {
    if (!canAccess(subject, area.accountTypes, area.permissions)) continue;
    for (const section of area.sections) {
      const item = section.items.find((candidate) =>
        canAccess(subject, candidate.accountTypes, candidate.permissions)
      );
      if (item) return item.route;
    }
  }

  return ROUTE_PATHS.institution.dashboard;
}

/**
 * Handles the login route.
 *
 * Once successfully authenticated, send the user to the workspace shell
 * matching their account type (institution or platform).
 */
export function LoginRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <SessionLoading />;
  }

  if (isAuthenticated && isSupportedAccount(user)) {
    return (
      <Navigate
        to={landingRoute(user!)}
        replace
      />
    );
  }

  return <LoginPage />;
}

/**
 * Handles the application root route.
 */
export function HomeRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <SessionLoading />;
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to={ROUTE_PATHS.login}
        replace
      />
    );
  }

  if (isSupportedAccount(user)) {
    return (
      <Navigate
        to={landingRoute(user)}
        replace
      />
    );
  }

  return (
    <Navigate
      to={ROUTE_PATHS.login}
      replace
    />
  );
}
