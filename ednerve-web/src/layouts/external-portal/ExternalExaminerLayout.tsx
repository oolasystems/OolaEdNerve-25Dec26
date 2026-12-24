import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { ClipboardList, LayoutDashboard, UserRound } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import GlobalHeader from "../../shared/layout/GlobalHeader";
const links = [
  { to: "/external/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/external/profile", label: "My Profile", icon: UserRound },
  { to: "/external/requests", label: "My Examination Requests", icon: ClipboardList },
];

export default function ExternalExaminerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-container external-portal-shell">
      <GlobalHeader onMenuClick={() => undefined} user={user} onLogout={handleLogout} />
      <div className="external-portal-shell-grid">
        <aside className="external-portal-sidebar">
          <div className="external-portal-brand">
            <strong>{user.active_role_assignments?.some((item) => item.role?.code === "visiting_faculty") ? "Visiting Faculty" : "External Examiner"}</strong>
            <span>Personal workspace</span>
          </div>
          <nav className="external-portal-nav" aria-label="External person navigation">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `external-portal-nav-link${isActive ? " active" : ""}`}>
                <Icon size={17} aria-hidden="true" />{label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="external-portal-content"><Outlet /></main>
      </div>
    </div>
  );
}
