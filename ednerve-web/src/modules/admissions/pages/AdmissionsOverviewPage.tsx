import { OolaAlert, OolaBadge } from "../../../components";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  RefreshCw,
  Users,
} from "lucide-react";

import { admissionService } from "../../../shared/services/admission-service";
import { Button, Spinner } from "../../../shared/ui";

const numberFormat = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

const STATUS: Record<string, { label: string; tone: "success" | "warning" | "info" | "danger" | "neutral" }> = {
  new: { label: "New", tone: "info" },
  under_review: { label: "Under review", tone: "warning" },
  shortlisted: { label: "Shortlisted", tone: "success" },
  waitlisted: { label: "Waitlisted", tone: "warning" },
  offered: { label: "Offer issued", tone: "info" },
  admitted: { label: "Admitted", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  enrolled: { label: "Enrolled", tone: "success" },
};

const AdmissionsOverviewPage = () => {
  const query = useQuery({
    queryKey: ["admissions", "dashboard"],
    queryFn: () => admissionService.getDashboard(),
  });

  if (query.isLoading) {
    return <div className="dashboard-state"><Spinner size={22} /><p>Loading admissions overview...</p></div>;
  }

  if (query.isError || !query.data) {
    return (
      <div className="admissions-dashboard-state">
        <OolaAlert role="alert" variant="error">Unable to load the admissions overview.</OolaAlert>
        <Button variant="secondary" onClick={() => void query.refetch()}><RefreshCw size={15} /> Retry</Button>
      </div>
    );
  }

  const { summary, intakes, recent_applications: recent } = query.data;
  const cards = [
    { label: "Total applications", value: summary.total_applications, hint: "All received applications", icon: Users, to: "/institution/admissions/applications" },
    { label: "Pending review", value: summary.new + summary.under_review, hint: `${summary.new} new · ${summary.under_review} under review`, icon: ClipboardCheck, to: "/institution/admissions/applications?status=new" },
    { label: "Documents pending", value: summary.applications_with_pending_documents, hint: `${summary.pending_document_files} files awaiting verification`, icon: FileCheck2, to: "/institution/admissions/applications" },
    { label: "Admitted", value: summary.admitted, hint: `${summary.enrolled} enrolled`, icon: GraduationCap, to: "/institution/admissions/applications?status=admitted" },
  ];

  return (
    <div className="admissions-overview">
      <div className="admissions-overview-toolbar">
        <div>
          <h2>Admissions Overview</h2>
          <p>Monitor applications, reviews, decisions and intake capacity.</p>
        </div>
        <Button variant="secondary" onClick={() => void query.refetch()} disabled={query.isFetching}>
          <RefreshCw size={15} className={query.isFetching ? "spinner" : undefined} /> Refresh
        </Button>
      </div>

      <div className="admissions-overview-stats">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link className="admissions-overview-stat" to={card.to} key={card.label}>
              <div className="admissions-overview-stat-top">
                <span>{card.label}</span>
                <Icon size={19} />
              </div>
              <strong>{numberFormat.format(card.value)}</strong>
              <small>{card.hint}</small>
            </Link>
          );
        })}
      </div>

      <div className="admissions-overview-secondary">
        <section className="admissions-overview-panel">
          <div className="admissions-overview-panel-heading">
            <div><h3>Application progress</h3><p>Current application status distribution</p></div>
            <Activity size={19} />
          </div>
          <div className="admissions-progress-list">
            {[
              ["New", summary.new], ["Under review", summary.under_review],
              ["Shortlisted", summary.shortlisted], ["Waitlisted", summary.waitlisted],
              ["Offer issued", summary.offered],
              ["Admitted", summary.admitted], ["Rejected", summary.rejected], ["Enrolled", summary.enrolled],
            ].map(([label, value]) => {
              const count = Number(value);
              const percent = summary.total_applications ? (count / summary.total_applications) * 100 : 0;
              return <div className="admissions-progress-row" key={label}>
                <div><span>{label}</span><strong>{numberFormat.format(count)}</strong></div>
                <div className="admissions-progress-track"><span style={{ width: `${percent}%` }} /></div>
              </div>;
            })}
          </div>
          <Link className="admissions-overview-link" to="/institution/admissions/applications">View applications <ArrowRight size={14} /></Link>
        </section>

        <section className="admissions-overview-panel">
          <div className="admissions-overview-panel-heading">
            <div><h3>Intake capacity</h3><p>Application demand and enrolled seats</p></div>
            <GraduationCap size={19} />
          </div>
          {intakes.length === 0 ? <p className="admissions-overview-empty">No admission intakes have been configured.</p> : (
            <div className="admissions-intake-list">
              {intakes.map((intake) => {
                const occupied = intake.seat_capacity - intake.seats_remaining;
                const percent = intake.seat_capacity ? Math.min(100, (occupied / intake.seat_capacity) * 100) : 0;
                return <div className="admissions-intake-row" key={intake.id}>
                  <div className="admissions-intake-row-heading">
                    <div><strong>{intake.programme?.name ?? intake.name}</strong><small>{intake.session?.name ?? "Academic session not set"} · {intake.applications_count} applications</small></div>
                    <OolaBadge variant={intake.status === "open" ? "success" : "neutral"}>{intake.status === "open" ? "Open" : "Closed"}</OolaBadge>
                  </div>
                  <div className="admissions-progress-track"><span style={{ width: `${percent}%` }} /></div>
                  <div className="admissions-intake-capacity"><span>{intake.enrolled_count} / {intake.seat_capacity} enrolled</span><span>{intake.seats_remaining} seats remaining</span></div>
                  {intake.close_date && <small className="admissions-intake-deadline">Closes {dateFormat.format(new Date(`${intake.close_date}T00:00:00`))}</small>}
                </div>;
              })}
            </div>
          )}
          <Link className="admissions-overview-link" to="/institution/admissions/intakes">Manage intakes <ArrowRight size={14} /></Link>
        </section>
      </div>

      <section className="admissions-overview-panel admissions-recent-panel">
        <div className="admissions-overview-panel-heading">
          <div><h3>Recent applications</h3><p>Latest applications received by the institution</p></div>
          <Link className="admissions-overview-link" to="/institution/admissions/applications">All applications <ArrowRight size={14} /></Link>
        </div>
        {recent.length === 0 ? <p className="admissions-overview-empty">No applications have been received yet.</p> : (
          <div className="admissions-recent-list">
            {recent.map((application) => {
              const meta = STATUS[application.status] ?? { label: application.status.replaceAll("_", " "), tone: "neutral" as const };
              return <Link className="admissions-recent-row" to="/institution/admissions/applications" key={application.id}>
                <div><strong>{application.applicant_name}</strong><small>{application.application_number} · {application.programme ?? "Programme unavailable"}</small></div>
                <div className="admissions-recent-meta"><OolaBadge variant={meta.tone}>{meta.label}</OolaBadge><small>{dateFormat.format(new Date(application.created_at))}</small></div>
              </Link>;
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdmissionsOverviewPage;
