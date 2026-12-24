import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function ExternalExaminerGuard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <div className="page-container page-container-centered"><p>Restoring your session…</p></div>;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace state={{ from: location }} />;
  const isExaminer = user.active_role_assignments?.some((assignment) => assignment.role?.code === "external_examiner" && assignment.status === "active");
  if (!isExaminer) return <Navigate to="/institution/dashboard" replace />;
  return <Outlet />;
}
