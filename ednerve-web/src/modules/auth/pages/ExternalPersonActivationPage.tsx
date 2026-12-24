import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, FormField, Input } from "../../../shared/ui";
import apiClient from "../../../shared/lib/api-client";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
export default function ExternalPersonActivationPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (password !== confirmation) { setError("Passwords do not match."); return; }
    setBusy(true);
    try {
      await apiClient.post("/public/external-person/accept-invitation", { token, password, password_confirmation: confirmation });
      setComplete(true);
    } catch (err) { setError(getApiErrorMessage(err, "Unable to activate this invitation. It may have expired or already been used.")); }
    finally { setBusy(false); }
  };

  return <div className="auth-page"><div className="page-card auth-card"><div className="page-heading"><h1>{complete ? "Portal account activated" : "Activate your OolaEdNerve portal"}</h1><p>{complete ? "Your invitation has been accepted. Sign in using the email address that received the invitation." : "Set a secure password to activate your invitation-only external person account."}</p></div>{complete ? <><Alert tone="success">Account activated successfully.</Alert><Button fullWidth onClick={() => navigate("/login", { replace: true })}>Continue to sign in</Button></> : <form className="auth-form" onSubmit={submit}>{!token && <Alert tone="error">The invitation link is incomplete.</Alert>}<FormField label="New password" htmlFor="external-password" required hint="Use at least 12 characters."><Input id="external-password" type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={12} maxLength={128} autoComplete="new-password" required /></FormField><FormField label="Confirm password" htmlFor="external-password-confirm" required><Input id="external-password-confirm" type="password" value={confirmation} onChange={e => setConfirmation(e.target.value)} minLength={12} maxLength={128} autoComplete="new-password" required /></FormField>{error && <Alert tone="error">{error}</Alert>}<Button type="submit" fullWidth loading={busy} disabled={!token}>Activate account</Button><p className="auth-form-footer"><Link to="/login">Return to sign in</Link></p></form>}</div></div>;
}
