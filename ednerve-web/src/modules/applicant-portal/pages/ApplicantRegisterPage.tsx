import { OolaAlert, OolaFormField, OolaInput } from "../../../components";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Mail, UserPlus } from "lucide-react";
import { applicantApi } from "../../../shared/services/applicant-portal-service";
import { getApplicantApiError } from "../api-error";
import { Button } from "../../../shared/ui";

import logo from "../../../assets/brand/oolaednerve-logo-light.svg";
export default function ApplicantRegisterPage() {
  const { institutionCode = "" } = useParams();
  const [form, setForm] = useState({ full_name: "", email: "", mobile_country_code: "+91", mobile: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      await applicantApi.register({
        institution_code: institutionCode,
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        mobile_country_code: form.mobile_country_code.trim(),
        mobile: form.mobile.trim(),
      });
      setSent(true);
    } catch (err) {
      setError(getApplicantApiError(err, "Unable to register. Please try again."));
    } finally { setBusy(false); }
  };

  return (
    <div className="public-portal applicant-auth-page">
      <div className="applicant-auth-wrap">
        <Link to={`/apply/${institutionCode}`} className="applicant-brand"><img src={logo} alt="OolaEdNerve" /></Link>
        <section className="public-portal-card applicant-auth-card">
          {sent ? (
            <>
              <div className="applicant-registration-success-icon" aria-hidden="true">
                <Mail size={27} strokeWidth={1.8} />
              </div>
              <span className="public-portal-eyebrow">Registration received</span>
              <h1 className="public-portal-title">Check your email</h1>
              <p className="public-portal-subtitle applicant-registration-success-copy">
                If your registration can be processed, a verification link will be sent to
                <strong className="applicant-registration-email"> {form.email}</strong>.
              </p>
              <div className="applicant-registration-notice" role="status">
                <CheckCircle2 size={19} aria-hidden="true" />
                <p>Check your inbox and spam folder. For your security, the verification link is time-limited and must be opened using the email address you registered with.</p>
              </div>
              <div className="applicant-auth-next-steps">
                <h2>What happens next?</h2>
                <ol className="applicant-verification-steps">
                  <li><span>1</span><div><strong>Open the verification email</strong><small>Look for the message from OolaEdNerve.</small></div></li>
                  <li><span>2</span><div><strong>Verify your email address</strong><small>Use the secure link in the message.</small></div></li>
                  <li><span>3</span><div><strong>Create your password</strong><small>Activate your applicant account and sign in.</small></div></li>
                </ol>
              </div>
              <div className="applicant-registration-actions">
                <p>Already activated? <Link to={`/apply/${institutionCode}/login`}>Sign in <ArrowRight size={14} /></Link></p>
                <p>Didn't receive the email? <Link to={`/apply/${institutionCode}/resend-verification`}>Request another verification email <ArrowRight size={14} /></Link></p>
              </div>
            </>
          ) : (
            <>
              <span className="public-portal-eyebrow">Applicant account</span>
              <h1 className="public-portal-title">Create your account</h1>
              <p className="public-portal-subtitle">Create an applicant account to start and manage your admission applications. Use an email address you can access.</p>
              <form className="applicant-auth-form" onSubmit={submit}>
                <OolaFormField label="Full name" htmlFor="full_name" required>
                  <OolaInput id="full_name" value={form.full_name} onChange={e => update("full_name")(e.target.value)} autoComplete="name" required maxLength={180} />
                </OolaFormField>
                <OolaFormField label="Email address" htmlFor="email" required>
                  <OolaInput id="email" type="email" value={form.email} onChange={e => update("email")(e.target.value)} autoComplete="email" required maxLength={190} />
                </OolaFormField>
                <div className="applicant-phone-grid">
                  <OolaFormField label="Country code" htmlFor="mobile_country_code">
                    <OolaInput id="mobile_country_code" type="tel" value={form.mobile_country_code} onChange={e => update("mobile_country_code")(e.target.value)} autoComplete="tel-country-code" maxLength={8} aria-label="Mobile country calling code" />
                  </OolaFormField>
                  <OolaFormField label="Mobile number" htmlFor="mobile" required>
                    <OolaInput id="mobile" type="tel" value={form.mobile} onChange={e => update("mobile")(e.target.value)} autoComplete="tel-national" required maxLength={30} />
                  </OolaFormField>
                </div>
                {error && <OolaAlert role="alert" variant="error">{error}</OolaAlert>}
                <Button type="submit" fullWidth loading={busy} icon={UserPlus}>Create account</Button>
              </form>
              <p className="applicant-auth-links">Already registered? <Link to={`/apply/${institutionCode}/login`}>Sign in</Link></p>
            </>
          )}
        </section>
        <p className="public-footer">© {new Date().getFullYear()} Oola Systems. All rights reserved.</p>
      </div>
    </div>
  );
}
