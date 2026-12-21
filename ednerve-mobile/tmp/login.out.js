import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View
} from "react-native";
import { BrandLogo } from "@/components/brand-logo";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import {
  getApiErrorStatus,
  getApiErrorMessage,
  getRetryAfterSeconds
} from "@/lib/api-error";
import { useAppColors } from "@/hooks/use-app-colors";
const MIN_ATTEMPT_GAP_MS = 800;
function LoginScreen() {
  const { login, isLoading, completeMfa } = useAuth();
  const { theme, toggle } = useTheme();
  const colors = useAppColors();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [mfaStep, setMfaStep] = React.useState(false);
  const [mfaToken, setMfaToken] = React.useState("");
  const [mfaCode, setMfaCode] = React.useState("");
  const [mfaError, setMfaError] = React.useState("");
  const [passwordVisible, setPasswordVisible] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [retryAfterSeconds, setRetryAfterSeconds] = React.useState(0);
  const submitLock = React.useRef(false);
  const lastSubmitAt = React.useRef(0);
  const hadCooldown = React.useRef(false);
  React.useEffect(() => {
    if (retryAfterSeconds <= 0) return;
    const timer = setTimeout(
      () => setRetryAfterSeconds((value) => Math.max(0, value - 1)),
      1e3
    );
    return () => clearTimeout(timer);
  }, [retryAfterSeconds]);
  React.useEffect(() => {
    if (retryAfterSeconds > 0) {
      hadCooldown.current = false;
      return;
    }
    if (hadCooldown.current) {
      hadCooldown.current = false;
      setError("");
    }
  }, [retryAfterSeconds]);
  const handleLogin = async () => {
    const normalizedEmail = email.trim();
    const now = Date.now();
    if (submitLock.current || submitting || isLoading || retryAfterSeconds > 0 || now - lastSubmitAt.current < MIN_ATTEMPT_GAP_MS || !normalizedEmail || !password) {
      return;
    }
    submitLock.current = true;
    lastSubmitAt.current = now;
    setSubmitting(true);
    setError("");
    try {
      const result = await login(normalizedEmail, password);
      if (result.mfa_required && result.mfa_token) {
        setMfaToken(result.mfa_token);
        setMfaStep(true);
      }
    } catch (err) {
      if (getApiErrorStatus(err) === 429) {
        const wait = getRetryAfterSeconds(err) ?? 60;
        hadCooldown.current = true;
        setRetryAfterSeconds(wait);
        setError(
          `Too many login attempts. Please try again in ${wait} seconds.`
        );
      } else {
        setError(
          getApiErrorMessage(
            err,
            "Unable to sign in. Please try again."
          )
        );
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };
  const handleMfaVerify = async () => {
    if (submitLock.current || submitting || mfaCode.trim().length !== 6) return;
    submitLock.current = true;
    setSubmitting(true);
    setMfaError("");
    try {
      await completeMfa(mfaToken, mfaCode.trim());
    } catch (err) {
      setMfaError(
        getApiErrorMessage(
          err,
          "Unable to verify the code. Please try again."
        )
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };
  const resetMfa = () => {
    setMfaStep(false);
    setMfaToken("");
    setMfaCode("");
    setMfaError("");
    setError("");
  };
  const canSubmit = mfaStep ? mfaCode.trim().length === 6 : email.trim().length > 0 && password.length > 0;
  const buttonTitle = submitting || isLoading ? "Signing in..." : mfaStep ? "Verify" : retryAfterSeconds > 0 ? `Try again in ${retryAfterSeconds}s` : "Sign in";
  return /* @__PURE__ */ jsxs(
    KeyboardAvoidingView,
    {
      behavior: Platform.OS === "ios" ? "padding" : void 0,
      style: [styles.container, { backgroundColor: colors.background }],
      children: [
        /* @__PURE__ */ jsx(
          Pressable,
          {
            style: ({ pressed }) => [
              styles.themeToggle,
              {
                borderColor: colors.border,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.75 : 1
              }
            ],
            onPress: toggle,
            accessibilityRole: "button",
            accessibilityLabel: theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
            accessibilityHint: "Changes the appearance of the app",
            children: /* @__PURE__ */ jsx(
              IconSymbol,
              {
                name: theme === "dark" ? "sun" : "moon",
                size: 20,
                color: colors.textSecondary
              }
            )
          }
        ),
        /* @__PURE__ */ jsxs(
          ScrollView,
          {
            contentContainerStyle: styles.scrollContent,
            keyboardShouldPersistTaps: "always",
            keyboardDismissMode: "on-drag",
            children: [
              /* @__PURE__ */ jsx(View, { style: styles.brandHeader, children: /* @__PURE__ */ jsx(BrandLogo, { width: 210 }) }),
              /* @__PURE__ */ jsxs(
                View,
                {
                  style: [
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      shadowColor: colors.cardShadow
                    }
                  ],
                  children: [
                    /* @__PURE__ */ jsx(View, { style: [styles.accentBar, { backgroundColor: colors.primary }] }),
                    /* @__PURE__ */ jsx(AppText, { variant: "h3", style: styles.cardTitle, children: mfaStep ? "Verify your identity" : "Welcome back" }),
                    /* @__PURE__ */ jsx(AppText, { variant: "small", style: styles.cardSubtitle, children: mfaStep ? "Enter the 6-digit code from your authenticator app." : "Sign in to your OolaEdNerve workspace \u2014 Platform Administration or Institution Administration." }),
                    !mfaStep ? /* @__PURE__ */ jsxs(Fragment, { children: [
                      /* @__PURE__ */ jsx(AppText, { variant: "label", style: styles.fieldLabel, children: "Email Address" }),
                      /* @__PURE__ */ jsxs(View, { style: styles.field, children: [
                        /* @__PURE__ */ jsx(View, { style: styles.fieldIcon, children: /* @__PURE__ */ jsx(IconSymbol, { name: "mail", size: 19, color: colors.textMuted }) }),
                        /* @__PURE__ */ jsx(
                          AppInput,
                          {
                            style: [styles.input, styles.inputWithIcon],
                            value: email,
                            onChangeText: (value) => {
                              setEmail(value);
                              if (error) setError("");
                            },
                            placeholder: "Email address",
                            placeholderTextColor: colors.textMuted,
                            keyboardType: "email-address",
                            autoCapitalize: "none",
                            autoCorrect: false,
                            autoComplete: "email",
                            textContentType: "emailAddress",
                            returnKeyType: "next",
                            editable: !submitting && !isLoading,
                            accessibilityLabel: "Email address"
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsx(AppText, { variant: "label", style: styles.fieldLabel, children: "Password" }),
                      /* @__PURE__ */ jsxs(View, { style: styles.field, children: [
                        /* @__PURE__ */ jsx(View, { style: styles.fieldIcon, children: /* @__PURE__ */ jsx(
                          IconSymbol,
                          {
                            name: "lock-keyhole",
                            size: 19,
                            color: colors.textMuted
                          }
                        ) }),
                        /* @__PURE__ */ jsx(
                          AppInput,
                          {
                            style: [
                              styles.input,
                              styles.inputWithIcon,
                              styles.inputWithAction
                            ],
                            value: password,
                            onChangeText: (value) => {
                              setPassword(value);
                              if (error) setError("");
                            },
                            placeholder: "Password",
                            placeholderTextColor: colors.textMuted,
                            secureTextEntry: !passwordVisible,
                            autoCapitalize: "none",
                            autoCorrect: false,
                            autoComplete: "password",
                            textContentType: "password",
                            returnKeyType: "go",
                            onSubmitEditing: handleLogin,
                            editable: !submitting && !isLoading,
                            accessibilityLabel: "Password"
                          }
                        ),
                        /* @__PURE__ */ jsx(
                          Pressable,
                          {
                            style: styles.eyeButton,
                            onPress: () => setPasswordVisible((visible) => !visible),
                            accessibilityRole: "button",
                            accessibilityLabel: passwordVisible ? "Hide password" : "Show password",
                            hitSlop: 10,
                            children: /* @__PURE__ */ jsx(
                              IconSymbol,
                              {
                                name: passwordVisible ? "eye-off" : "eye",
                                size: 20,
                                color: colors.textMuted
                              }
                            )
                          }
                        )
                      ] })
                    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                      /* @__PURE__ */ jsx(AppText, { variant: "label", style: styles.fieldLabel, children: "Verification Code" }),
                      /* @__PURE__ */ jsx(
                        AppInput,
                        {
                          style: styles.input,
                          value: mfaCode,
                          onChangeText: setMfaCode,
                          placeholder: "6-digit code",
                          keyboardType: "number-pad",
                          maxLength: 6,
                          autoCapitalize: "none",
                          autoCorrect: false,
                          autoComplete: "one-time-code",
                          textContentType: "oneTimeCode",
                          returnKeyType: "go",
                          onSubmitEditing: handleMfaVerify,
                          editable: !submitting && !isLoading,
                          accessibilityLabel: "Verification code"
                        }
                      )
                    ] }),
                    !!(error || mfaError) && /* @__PURE__ */ jsxs(
                      View,
                      {
                        style: [
                          styles.errorBox,
                          {
                            borderColor: `${colors.danger}4D`,
                            backgroundColor: `${colors.danger}14`
                          }
                        ],
                        accessibilityLiveRegion: "polite",
                        children: [
                          /* @__PURE__ */ jsx(
                            IconSymbol,
                            {
                              name: "alert-circle",
                              size: 18,
                              color: colors.danger
                            }
                          ),
                          /* @__PURE__ */ jsx(
                            AppText,
                            {
                              variant: "error",
                              style: [styles.errorText, { color: colors.danger }],
                              children: error || mfaError
                            }
                          )
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsx(
                      AppButton,
                      {
                        icon: mfaStep ? "key-round" : "lock-keyhole",
                        title: buttonTitle,
                        titleColor: colors.primaryForeground,
                        loading: submitting || isLoading,
                        disabled: !canSubmit || submitting || isLoading || retryAfterSeconds > 0,
                        onPress: mfaStep ? handleMfaVerify : handleLogin,
                        style: [
                          styles.submitButton,
                          { backgroundColor: colors.primary }
                        ]
                      }
                    ),
                    mfaStep && /* @__PURE__ */ jsx(
                      Pressable,
                      {
                        style: styles.linkButton,
                        onPress: resetMfa,
                        disabled: submitting,
                        accessibilityRole: "button",
                        accessibilityLabel: "Use a different account",
                        children: /* @__PURE__ */ jsx(
                          AppText,
                          {
                            variant: "small",
                            style: [styles.linkText, { color: colors.primary }],
                            children: "Use a different account"
                          }
                        )
                      }
                    ),
                    /* @__PURE__ */ jsxs(View, { style: styles.securityNote, children: [
                      /* @__PURE__ */ jsx(
                        IconSymbol,
                        {
                          name: "shield-check",
                          size: 16,
                          color: colors.textAccent
                        }
                      ),
                      /* @__PURE__ */ jsx(
                        AppText,
                        {
                          variant: "tiny",
                          style: [styles.securityText, { color: colors.textMuted }],
                          children: "Secure OolaEdNerve access"
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsx(AppText, { variant: "tiny", style: styles.footer, children: "\xA9 2026 Oola Systems. All rights reserved." })
                  ]
                }
              )
            ]
          }
        )
      ]
    }
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 72,
    paddingBottom: 32,
    flexGrow: 1,
    justifyContent: "center"
  },
  themeToggle: {
    position: "absolute",
    top: 16,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3
  },
  brandHeader: { alignItems: "center", marginBottom: 24 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 5
  },
  accentBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4
  },
  cardTitle: { marginBottom: 6 },
  cardSubtitle: { marginBottom: 22, lineHeight: 18 },
  field: { position: "relative", marginBottom: 14 },
  fieldLabel: { marginBottom: 8, marginTop: 4 },
  fieldIcon: {
    position: "absolute",
    left: 14,
    top: 16,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center"
  },
  input: {
    height: 52,
    minHeight: 52,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16
  },
  inputWithIcon: { paddingLeft: 44 },
  inputWithAction: { paddingRight: 48 },
  eyeButton: {
    position: "absolute",
    right: 8,
    top: 14,
    padding: 8,
    borderRadius: 6
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 4,
    marginBottom: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1
  },
  errorText: { flex: 1, marginTop: 0 },
  submitButton: {
    marginTop: 4,
    minHeight: 54,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center"
  },
  linkButton: { alignSelf: "center", marginTop: 10, paddingVertical: 6 },
  linkText: { fontWeight: "600" },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(13, 41, 62, 0.12)"
  },
  securityText: { fontSize: 11 },
  footer: { textAlign: "center", marginTop: 14 }
});
export {
  LoginScreen as default
};
