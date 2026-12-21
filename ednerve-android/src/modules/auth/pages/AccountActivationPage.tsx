import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useTheme } from "../../../contexts/ThemeProvider";
import { Alert, Button, FormField, Input } from "../../../shared/ui";
import apiClient from "../../../shared/lib/api-client";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import logo from "../../../assets/brand/oolaednerve-logo.svg";
import logoLight from "../../../assets/brand/oolaednerve-logo-light.svg";
import "../auth.css";

export default function AccountActivationPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  // Keep the intent after the one-time query string is removed from the URL.
  const [isPasswordReset] = useState(() => params.get("mode") === "reset");
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await apiClient.post("/auth/password/setup", {
        token,
        password,
        password_confirmation: confirmation,
      });
      // Remove the one-time secret from the address bar and browser history.
      navigate("/activate-account", { replace: true });
      setComplete(true);
    } catch (err) {
      setError(getApiErrorMessage(err, isPasswordReset ? "Unable to set your ERP password." : "Unable to activate your ERP account."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="page-card auth-card">
        <div className="auth-brand">
          <img src={resolvedTheme === "dark" ? logoLight : logo} alt="OolaEdNerve - Higher Education ERP Platform" />
        </div>
        <div className="page-heading">
          <h1>{complete ? (isPasswordReset ? "Your password has been updated" : "Your student account is ready") : (isPasswordReset ? "Set a new ERP password" : "Activate your ERP account")}</h1>
          <p>
            {complete
              ? "Your password has been set. You can now sign in to OolaEdNerve using your registered email address."
              : isPasswordReset
                ? "Choose a new secure password for your existing OolaEdNerve student account."
                : "Set a secure password to activate the ERP account created by your institution."}
          </p>
        </div>
        {complete ? (
          <>
            <Alert tone="success">
              {isPasswordReset
                ? "Password updated successfully. Your account status has not changed."
                : "Account activated successfully. Your student role is now available when you sign in."}
            </Alert>
            <Button fullWidth onClick={() => navigate("/login", { replace: true })}>Continue to sign in</Button>
          </>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            {!token && <Alert tone="error">This activation link is incomplete. Please open the full link from your institution's email.</Alert>}
            <FormField label="New password" htmlFor="student-activation-password" required hint="Use at least 12 characters.">
              <div className="auth-password-control">
                <Input id="student-activation-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} maxLength={128} autoComplete="new-password" required />
                <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} title={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </FormField>
            <FormField label="Confirm password" htmlFor="student-activation-confirmation" required>
              <div className="auth-password-control">
                <Input id="student-activation-confirmation" type={showConfirmation ? "text" : "password"} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength={12} maxLength={128} autoComplete="new-password" required />
                <button type="button" className="auth-password-toggle" onClick={() => setShowConfirmation((value) => !value)} aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"} aria-pressed={showConfirmation} title={showConfirmation ? "Hide confirmation password" : "Show confirmation password"}>
                  {showConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </FormField>
            <p className="auth-security-note"><ShieldCheck size={15} /> Your password is never sent to the institution or displayed in account notifications.</p>
            {error && <Alert tone="error">{error}</Alert>}
            <Button type="submit" fullWidth loading={busy} disabled={!token}>
              {isPasswordReset ? "Update password" : "Activate account"}
            </Button>
            <p className="auth-form-footer"><Link to="/login">Return to sign in</Link></p>
          </form>
        )}
      </div>
    </div>
  );
}
