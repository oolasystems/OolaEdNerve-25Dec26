import { GraduationCap, IdCard, CalendarDays } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { Alert } from "../../../shared/ui";
import "../../institution/institution.css";
import "./student.css";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const profile = user?.student_profile;

  if (!user || !profile) {
    return (
      <Alert tone="warning">
        Your student account is active, but an enrolment profile is not yet linked. Please contact the institution office.
      </Alert>
    );
  }

  const cards = [
    {
      label: "Registration number",
      value: profile.registration_number ?? "Pending",
      icon: IdCard,
    },
    {
      label: "Programme",
      value: profile.programme?.name ?? "Not assigned",
      icon: GraduationCap,
    },
    {
      label: "Academic session",
      value: profile.academic_session?.name ?? "Not assigned",
      icon: CalendarDays,
    },
  ];

  return (
    <div className="student-dashboard">
      <div className="institution-admin-grid student-dashboard-grid" aria-label="Student overview">
        {cards.map(({ label, value, icon: Icon }) => (
          <section className="institution-admin-panel student-summary-card" key={label}>
            <div className="institution-dashboard-stat-header">
              <div className="student-summary-copy">
                <strong className="institution-dashboard-stat-value student-summary-value">{value}</strong>
                <span className="institution-dashboard-stat-label">{label}</span>
              </div>
              <Icon size={26} aria-hidden="true" />
            </div>
          </section>
        ))}

        <section className="institution-admin-panel student-welcome-card">
          <h3>Welcome, {user.name}</h3>
          <p>
            Your student account is active. Your academic information and
            student services will be available in this workspace.
          </p>
          <dl className="student-welcome-details">
            <div>
              <dt>Enrolment status</dt>
              <dd>{profile.enrollment_status ?? "Not available"}</dd>
            </div>
            <div>
              <dt>Institution</dt>
              <dd>{user.institution?.name ?? "—"}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
