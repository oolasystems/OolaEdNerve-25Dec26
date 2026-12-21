import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Sun, Moon, Monitor, ShieldCheck, ClipboardPaste } from "lucide-react";
import axios from "axios";

import { useAuth } from "../../../contexts/AuthContext";
import { useTheme } from "../../../contexts/ThemeProvider";
import "../auth.css";
import logo from "../../../assets/brand/oolaednerve-logo.svg";
import logoLight from "../../../assets/brand/oolaednerve-logo-light.svg";

const AuthThemeToggle = () => {
  const { preference, toggle } = useTheme();

  const Icon =
    preference === "dark" ? Moon : preference === "system" ? Monitor : Sun;

  const label =
    preference === "dark"
      ? "Switch to System theme"
      : preference === "system"
        ? "Switch to Light theme"
        : "Switch to Dark theme";

  return (
    <button
      type="button"
      className="theme-toggle auth-theme-toggle"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <Icon size={18} strokeWidth={1.8} />
    </button>
  );
};

function MfaChallengePage() {
  const { completeMfa } = useAuth();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const mfaToken = (location.state as { mfaToken?: string } | null)?.mfaToken;

  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showClipboardPrompt, setShowClipboardPrompt] = useState(false);
  const codeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    codeInputRef.current?.focus();

    // When the user returns from Microsoft Authenticator, offer a
    // user-triggered clipboard read. Android requires a user gesture
    // before an app can read clipboard contents.
    let wasHidden = false;
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        wasHidden = true;
      } else if (document.visibilityState === "visible" && wasHidden) {
        wasHidden = false;
        setShowClipboardPrompt(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const handlePasteCode = async () => {
    setErrorMessage("");

    // Read the clipboard directly in the click handler. Browsers (especially
    // mobile browsers and installed PWAs) require a current user gesture.
    const clipboard = navigator.clipboard;
    if (!clipboard || typeof clipboard.readText !== "function") {
      setErrorMessage(
        "Clipboard access is unavailable. Tap the code field, then use Paste (or Ctrl+V) to enter your code."
      );
      codeInputRef.current?.focus();
      return;
    }

    try {
      const clipboardText = (await clipboard.readText()).trim();
      if (!clipboardText) {
        setErrorMessage(
          "Your clipboard is empty. Copy your authenticator code, then try again or paste it directly into the code field."
        );
        codeInputRef.current?.focus();
        return;
      }

      // Keep recovery-code formatting intact; remove only surrounding whitespace.
      setCode(clipboardText);
      setShowClipboardPrompt(false);
      codeInputRef.current?.focus();
    } catch {
      setErrorMessage(
        "The browser blocked clipboard access. Tap the code field and use Paste (or Ctrl+V) to enter your code."
      );
      codeInputRef.current?.focus();
    }
  };

  // No token means we arrived without a password step — bounce to login.
  if (!mfaToken) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await completeMfa(mfaToken, code.trim());
      // Authenticated now — the home route redirects to the right workspace.
      navigate("/", { replace: true });
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setErrorMessage(
          error.response?.data?.errors?.code?.[0] ||
            error.response?.data?.message ||
            "Invalid code. Try again."
        );
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("An unexpected error occurred.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthThemeToggle />

      <div className="page-card auth-card">
        <div className="auth-brand">
          <img
            src={resolvedTheme === "dark" ? logoLight : logo}
            alt="OolaEdNerve - Higher Education ERP Platform"
          />
        </div>

        <div className="page-heading">
          <h1>Two-step verification</h1>
          <p>Enter the 6-digit code from your authenticator app, or one of your recovery codes.</p>
        </div>

        {showClipboardPrompt && (
          <div className="mfa-clipboard-backdrop" role="presentation">
            <section
              className="mfa-clipboard-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mfa-clipboard-title"
            >
              <h2 id="mfa-clipboard-title">Back from Microsoft Authenticator?</h2>
              <p>Copy the latest verification code in Microsoft Authenticator, then paste it here.</p>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={handlePasteCode}
                disabled={isSubmitting}
              >
                <ClipboardPaste size={17} />
                Paste code from clipboard
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => setShowClipboardPrompt(false)}
                disabled={isSubmitting}
              >
                Enter code manually
              </button>
            </section>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {errorMessage && (
            <div className="form-error" role="alert">
              {errorMessage}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="mfa-code" className="form-label">
              Verification code
            </label>

            <div className="form-control-wrapper">
              <ShieldCheck size={19} className="form-control-icon" />
              <input
                id="mfa-code"
                ref={codeInputRef}
                type={showCode ? "text" : "password"}
                inputMode="numeric"
                className="form-control form-control-with-icon"
                placeholder="123456"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="one-time-code"
                autoFocus
                required
                minLength={6}
                disabled={isSubmitting}
              />
              <button
                type="button"
                className="form-control-action"
                onClick={() => setShowCode((v) => !v)}
                aria-label={showCode ? "Hide code" : "Show code"}
                tabIndex={-1}
              >
                {showCode ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button
              type="button"
              className="mfa-paste-button"
              onClick={handlePasteCode}
              disabled={isSubmitting}
            >
              <ClipboardPaste size={16} />
              Paste Code
            </button>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
            <LockKeyhole size={17} />
            {isSubmitting ? "Verifying..." : "Verify & sign in"}
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => navigate("/login")}
            disabled={isSubmitting}
          >
            Use a different account
          </button>
        </form>
      </div>
    </div>
  );
}

export default MfaChallengePage;
