import { OolaAlert } from "../../../components";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, GraduationCap, MapPin } from "lucide-react";

import { publicPortalService } from "../../../shared/services/public-portal-service";
import logo from "../../../assets/brand/oolaednerve-logo-light.svg";
import { LoadingState } from "../../../shared/ui";

function formatDate(value: string | null): string {
  if (!value) return "To be announced";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

function safeWebsite(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Institution-specific public admissions landing page.
 * Registration remains account-first; applicants create an account before
 * selecting and completing an application in their workspace.
 */
export default function ApplicantEntryPage() {
  const { institutionCode = "" } = useParams<{ institutionCode: string }>();
  const institutionQuery = useQuery({
    queryKey: ["public", "portal", institutionCode],
    queryFn: () => publicPortalService.getInstitution(institutionCode),
    enabled: Boolean(institutionCode),
  });

  const data = institutionQuery.data;
  const institution = data?.institution;
  const website = safeWebsite(institution?.website ?? null);

  return (
    <main className="public-portal">
      <div className="public-portal-container">
        <div className="public-portal-brand">
          <img src={logo} alt="OolaEdNerve" />
          <span>Admissions Portal</span>
        </div>

        {institutionQuery.isPending && (
          <div className="public-portal-card" aria-live="polite">
            <LoadingState message="Loading institution admissions..." />
          </div>
        )}

        {institutionQuery.isError && (
          <div className="public-portal-card">
            <OolaAlert role="alert" variant="error">
              We could not load this institution's admissions information. Check
              the institution link or contact its admissions office.
            </OolaAlert>
          </div>
        )}

        {institution && (
          <>
            <section className="public-portal-card" aria-labelledby="admissions-title">
              <span className="public-portal-eyebrow">Official admissions</span>
              <h1 id="admissions-title" className="public-portal-title">
                {institution.name}
              </h1>
              <p className="public-portal-subtitle">
                Explore the currently open admission intakes, create your applicant
                account, and complete your application online.
              </p>
              <div className="public-intake-meta" aria-label="Institution details">
                {institution.institution_type && (
                  <span><GraduationCap size={16} /> {institution.institution_type}</span>
                )}
                {(institution.city || institution.state) && (
                  <span><MapPin size={16} /> {[institution.city, institution.state].filter(Boolean).join(", ")}</span>
                )}
                {website && (
                  <span>
                    <a href={website} target="_blank" rel="noreferrer">Institution website</a>
                  </span>
                )}
              </div>
              <div className="public-entry-actions">
                <Link className="public-apply-button" to={`/apply/${encodeURIComponent(institutionCode)}/register`}>
                  Create applicant account <ArrowRight size={17} />
                </Link>
                <Link className="public-entry-secondary" to={`/apply/${encodeURIComponent(institutionCode)}/login`}>
                  Applicant sign in
                </Link>
                <Link className="public-entry-secondary" to={`/apply/${encodeURIComponent(institutionCode)}/status`}>
                  Track an application
                </Link>
              </div>
            </section>

            <section className="public-entry-intakes" aria-labelledby="open-intakes-title">
              <div className="public-entry-section-heading">
                <span className="public-portal-eyebrow">Applications</span>
                <h2 id="open-intakes-title">Open admission intakes</h2>
              </div>
              {data.intakes.length > 0 ? (
                <div className="public-intake-list">
                  {data.intakes.map((intake) => (
                    <article className="public-intake-card" key={intake.id}>
                      <h3>{intake.programme_name ?? intake.name}</h3>
                      <p>{intake.name}</p>
                      <div className="public-intake-meta">
                        {intake.programme_code && <span>{intake.programme_code}</span>}
                        {intake.programme_level && <span>{intake.programme_level}</span>}
                        {intake.session_code && <span>Session {intake.session_code}</span>}
                      </div>
                      <div className="public-intake-meta">
                        <span><CalendarDays size={15} /> Closes {formatDate(intake.close_date)}</span>
                        <span>{intake.seats_remaining} seats remaining</span>
                      </div>
                      <Link
                        className="public-apply-button"
                        to={`/apply/${encodeURIComponent(institutionCode)}/register`}
                        aria-label={`Create account to apply for ${intake.programme_name ?? intake.name}`}
                      >
                        Apply for this programme <ArrowRight size={16} />
                      </Link>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="public-portal-card public-no-open-intakes">
                  No admission intakes are currently open. Please check again later
                  or contact the institution's admissions office.
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
