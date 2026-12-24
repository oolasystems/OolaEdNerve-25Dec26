import { Link } from "react-router-dom";
import { ClipboardList, UserRound } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";

export default function ExternalExaminerDashboardPage() {
  const { user } = useAuth();
  return (
    <div className="external-portal external-portal-page">
      <header className="external-portal-page-heading">
        <h1>Examiner Dashboard</h1>
        <p>Welcome, {user?.name}. Manage your professional profile and examination engagements here.</p>
      </header>
      <div className="external-portal-grid">
        <Link to="/external/profile" className="external-portal-card">
          <UserRound size={22} aria-hidden="true" />
          <h2>My Profile</h2>
          <p>Maintain your professional details for institutional verification and future appointments.</p>
          <span className="external-portal-card-action">Open profile →</span>
        </Link>
        <Link to="/external/requests" className="external-portal-card">
          <ClipboardList size={22} aria-hidden="true" />
          <h2>My Examination Requests</h2>
          <p>Review appointment invitations and manage your responses.</p>
          <span className="external-portal-card-action">View requests →</span>
        </Link>
      </div>
    </div>
  );
}
