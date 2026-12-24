import { OolaAlert, OolaFormField, OolaInput } from "../../../components";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { applicantApi } from "../../../shared/services/applicant-portal-service";
import { getApplicantApiError } from "../api-error";
import { Button } from "../../../shared/ui";
import logo from "../../../assets/brand/oolaednerve-logo-light.svg";
export default function ApplicantResetPasswordPage() {
  const { institutionCode = "" } = useParams();
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await applicantApi.resetPassword({
        institution_code: institutionCode,
        email,
        token,
        password,
        password_confirmation: confirmation,
      });
      setComplete(true);
    } catch (err) {
      setError(getApplicantApiError(err, "The password reset link is invalid or has expired."));
    } finally {
      setBusy(false);
    }
  };

  const linkIsComplete = Boolean(institutionCode && email && token);

  return (
    <div className="public-portal applicant-auth-page">
      <div className="applicant-auth-wrap">
        <Link to={`/apply/${institutionCode}/login`} className="applicant-brand">
          <img src={logo} alt="OolaEdNerve" />
        </Link>
        <section className="public-portal-card applicant-auth-card">
          <span className="public-portal-eyebrow">Applicant account recovery</span>
          <h1 className="public-portal-title">{complete ? "Password updated" : "Reset your password"}</h1>
          {complete ? (
            <>
              <OolaAlert role="alert" variant="success">Your password has been reset. Other applicant sessions have been signed out.</OolaAlert>
              <Button fullWidth onClick={() => navigate(`/apply/${institutionCode}/login`, { replace: true })}>Continue to sign in</Button>
            </>
          ) : (
            <form className="applicant-auth-form" onSubmit={submit}>
              {!linkIsComplete && <OolaAlert role="alert" variant="error">This password reset link is incomplete. Request a new link.</OolaAlert>}
              <OolaFormField label="New password" htmlFor="password" required hint="Use at least 12 characters.">
                <div className="applicant-password-control">
                  <OolaInput id="password" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} minLength={12} maxLength={128} autoComplete="new-password" required />
                  <button type="button" className="applicant-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} title={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </OolaFormField>
              <OolaFormField label="Confirm new password" htmlFor="confirmation" required>
                <div className="applicant-password-control">
                  <OolaInput id="confirmation" type={showConfirmation ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} minLength={12} maxLength={128} autoComplete="new-password" required />
                  <button type="button" className="applicant-password-toggle" onClick={() => setShowConfirmation(value => !value)} aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"} aria-pressed={showConfirmation} title={showConfirmation ? "Hide confirmation password" : "Show confirmation password"}>
                    {showConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </OolaFormField>
              {error && <OolaAlert role="alert" variant="error">{error}</OolaAlert>}
              <Button type="submit" fullWidth loading={busy} disabled={!linkIsComplete}>Reset password</Button>
            </form>
          )}
          {!complete && <p className="applicant-auth-links"><Link to={`/apply/${institutionCode}/forgot-password`}>Request a new reset link</Link></p>}
        </section>
      </div>
    </div>
  );
}
