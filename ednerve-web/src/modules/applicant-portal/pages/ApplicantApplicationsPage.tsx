import { OolaAlert } from "../../../components";
import { useCallback, useEffect, useState } from "react";
import { FilePlus2, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { applicantApi, type ApplicantApplication, type ApplicantAdmissionOffer } from "../../../shared/services/applicant-portal-service";
import { getApplicantApiError } from "../api-error";
import { Button, Card, LoadingState } from "../../../shared/ui";

const formatStatus = (status: string) => {
  if (status === "rejected") return "Declined";
  if (status === "issued") return "Awaiting response";
  return status.replaceAll("_", " ");
};

export default function ApplicantApplicationsPage() {
  const location = useLocation();
  const successMessage = (location.state as { successMessage?: string } | null)?.successMessage;
  const [items, setItems] = useState<ApplicantApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offers, setOffers] = useState<ApplicantAdmissionOffer[]>([]);
  const [respondingOfferId, setRespondingOfferId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [applications, admissionOffers] = await Promise.all([
        applicantApi.applications(),
        applicantApi.admissionOffers(),
      ]);
      setItems([...applications].sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || "")));
      setOffers(admissionOffers);
      setError("");
    } catch (requestError) {
      setError(getApplicantApiError(requestError, "Unable to load applications."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const fetchInitialApplications = async () => {
      try {
        const [applications, admissionOffers] = await Promise.all([
          applicantApi.applications(),
          applicantApi.admissionOffers(),
        ]);
        if (active) {
          setItems([...applications].sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || "")));
          setOffers(admissionOffers);
          setError("");
        }
      } catch (requestError) {
        if (active) {
          setError(getApplicantApiError(requestError, "Unable to load applications."));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchInitialApplications();

    return () => {
      active = false;
    };
  }, []);

  const respondToOffer = async (offer: ApplicantAdmissionOffer, response: "accepted" | "rejected") => {
    setRespondingOfferId(offer.id);
    try {
      await applicantApi.respondToAdmissionOffer(
        offer.id,
        response,
        response === "rejected" ? "Declined by applicant." : undefined,
      );
      await load();
    } catch (requestError) {
      setError(getApplicantApiError(requestError, "Unable to record your offer response."));
    } finally {
      setRespondingOfferId(null);
    }
  };

  return (
    <div className="applicant-page">
      <div className="applicant-page-heading">
        <div>
          <span className="public-portal-eyebrow">Applicant workspace</span>
          <h1 className="public-portal-title">My applications</h1>
          <p className="public-portal-subtitle">Review your applications or continue completing a saved draft.</p>
        </div>
        <Link className="btn btn-primary" to="/applicant/applications/new"><FilePlus2 size={16} /> New application</Link>
      </div>

      <div className="applicant-applications-toolbar">
        <p>{loading ? "Loading applications…" : `${items.length} ${items.length === 1 ? "application" : "applications"} found`}</p>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => { setLoading(true); void load(); }} loading={loading}>Refresh</Button>
      </div>

      {successMessage && <OolaAlert role="alert" variant="success">{successMessage}</OolaAlert>}
      {error && <OolaAlert role="alert" variant="error">{error}</OolaAlert>}

      {offers.length > 0 && <section className="applicant-offers-panel">
        <h2>Admission offers</h2>
        {offers.map(offer => <Card key={offer.id} className="applicant-application-card">
          <div className="applicant-application-row">
            <div className="applicant-application-main">
              <span className="applicant-application-overline">{offer.offer_number} · {offer.application_number}</span>
              <strong>{offer.offer_type.replaceAll("_", " ")} offer</strong>
              {offer.conditions && <p>{offer.conditions}</p>}
              {offer.expires_at && <small>Respond by: {new Date(offer.expires_at).toLocaleString("en-IN")}</small>}
            </div>
            <div className="applicant-application-actions">
              <span className={`applicant-status ${offer.status}`}>{formatStatus(offer.status)}</span>
              {offer.status === "issued" && <>
                <Button size="sm" onClick={() => void respondToOffer(offer, "accepted")} disabled={respondingOfferId !== null}><CheckCircle2 size={14}/> Accept</Button>
                <Button size="sm" variant="secondary" onClick={() => void respondToOffer(offer, "rejected")} disabled={respondingOfferId !== null}><XCircle size={14}/> Decline</Button>
              </>}
            </div>
          </div>
        </Card>)}
      </section>}

      {loading ? <LoadingState message="Loading applications..." /> : items.length === 0 ? (
        <Card className="applicant-workspace-empty">
          <span><FileTextIcon /></span>
          <h2>No applications yet</h2>
          <p>Browse the currently open admission intakes and select a programme to start your first application.</p>
          <Link to="/applicant/applications/new" className="btn btn-primary">Browse available programmes</Link>
        </Card>
      ) : (
        <div className="applicant-application-list">
          {items.map(item => (
            <Card key={item.id} className="applicant-application-card">
              <div className="applicant-application-row">
                <div className="applicant-application-main">
                  <span className="applicant-application-overline">Application {item.application_number}</span>
                  <strong>{item.programme || "Programme details unavailable"}</strong>
                  <p>{[item.intake, item.academic_session].filter(Boolean).join(" · ") || "Admission intake details unavailable"}</p>
                  {item.updated_at && <small>Last updated: {new Date(item.updated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</small>}
                </div>
                <div className="applicant-application-actions">
                  <span className={`applicant-status ${item.status}`}>{formatStatus(item.status)}</span>
                  <Link to={`/applicant/applications/${item.id}`} className="btn btn-secondary btn-sm">{item.status === "draft" ? "Continue draft" : "View application"}</Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="applicant-applications-note">Application status and available actions are determined by your institution.</p>
    </div>
  );
}

function FileTextIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>;
}
