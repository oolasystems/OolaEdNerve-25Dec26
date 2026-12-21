import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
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
  getRetryAfterSeconds,
} from "@/lib/api-error";
import { useAppColors } from "@/hooks/use-app-colors";

const MIN_ATTEMPT_GAP_MS = 800;

export default function LoginScreen() {
  const { login, applyLogin, isLoading, completeMfa } = useAuth();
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
      1000,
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

    if (
      submitLock.current ||
      submitting ||
      isLoading ||
      retryAfterSeconds > 0 ||
      now - lastSubmitAt.current < MIN_ATTEMPT_GAP_MS ||
      !normalizedEmail ||
      !password
    ) {
      return;
    }

    submitLock.current = true;
    lastSubmitAt.current = now;
    setSubmitting(true);
    setError("");

    try {
      const result = await login(normalizedEmail, password);
      if (result.mfa_required) {
        if (!result.mfa_token) {
          throw new Error("The server did not return an MFA challenge token.");
        }
        setMfaToken(result.mfa_token);
        setMfaStep(true);
        return;
      }

      // Persist the session and publish authenticated state before routing.
      await applyLogin(result);
    } catch (err: any) {
      if (getApiErrorStatus(err) === 429) {
        const wait = getRetryAfterSeconds(err) ?? 60;
        hadCooldown.current = true;
        setRetryAfterSeconds(wait);
        setError(
          `Too many login attempts. Please try again in ${wait} seconds.`,
        );
      } else {
        setError(
          getApiErrorMessage(
            err,
            "Unable to sign in. Please try again.",
          ),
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
    } catch (err: any) {
      setMfaError(
        getApiErrorMessage(
          err,
          "Unable to verify the code. Please try again.",
        ),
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

  const canSubmit = mfaStep
    ? mfaCode.trim().length === 6
    : email.trim().length > 0 && password.length > 0;

  const buttonTitle = submitting || isLoading
    ? "Signing in..."
    : mfaStep
      ? "Verify"
      : retryAfterSeconds > 0
        ? `Try again in ${retryAfterSeconds}s`
        : "Sign in";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <Pressable
        style={({ pressed }) => [
          styles.themeToggle,
          {
            borderColor: colors.border,
            backgroundColor: colors.surface,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={
          theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
        }
        accessibilityHint="Changes the appearance of the app"
      >
        <IconSymbol
          name={theme === "dark" ? "sun" : "moon"}
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="on-drag"
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.cardShadow,
            },
          ]}
        >
          <View style={[styles.accentBar, { backgroundColor: colors.primary }]} />

          <View style={styles.brandHeader}>
            <BrandLogo width={250} />
          </View>
          <View style={[styles.brandDivider, { backgroundColor: colors.border }]} />

          <AppText variant="h3" style={styles.cardTitle}>
            {mfaStep ? "Verify your identity" : "Welcome back"}
          </AppText>
          <AppText variant="small" style={styles.cardSubtitle}>
            {mfaStep
              ? "Enter the 6-digit code from your authenticator app."
              : "Sign in to your OolaEdNerve workspace — Platform Administration or Institution Administration."}
          </AppText>

          {!mfaStep ? (
            <>
              <AppText variant="label" style={styles.fieldLabel}>
                Email Address
              </AppText>
              <View style={styles.field}>
                <View style={styles.fieldIcon}>
                  <IconSymbol name="mail" size={19} color={colors.textMuted} />
                </View>
                <AppInput
                  style={[styles.input, styles.inputWithIcon]}
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    if (error) setError("");
                  }}
                  placeholder="Email address"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  editable={!submitting && !isLoading}
                  accessibilityLabel="Email address"
                />
              </View>

              <AppText variant="label" style={styles.fieldLabel}>
                Password
              </AppText>
              <View style={styles.field}>
                <View style={styles.fieldIcon}>
                  <IconSymbol
                    name="lock-keyhole"
                    size={19}
                    color={colors.textMuted}
                  />
                </View>
                <AppInput
                  style={[
                    styles.input,
                    styles.inputWithIcon,
                    styles.inputWithAction,
                  ]}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    if (error) setError("");
                  }}
                  placeholder="Password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!passwordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={handleLogin}
                  editable={!submitting && !isLoading}
                  accessibilityLabel="Password"
                />
                <Pressable
                  style={styles.eyeButton}
                  onPress={() => setPasswordVisible((visible) => !visible)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    passwordVisible ? "Hide password" : "Show password"
                  }
                  hitSlop={10}
                >
                  <IconSymbol
                    name={passwordVisible ? "eye-off" : "eye"}
                    size={20}
                    color={colors.textMuted}
                  />
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <AppText variant="label" style={styles.fieldLabel}>
                Verification Code
              </AppText>
              <AppInput
                style={styles.input}
                value={mfaCode}
                onChangeText={setMfaCode}
                placeholder="6-digit code"
                keyboardType="number-pad"
                maxLength={6}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                returnKeyType="go"
                onSubmitEditing={handleMfaVerify}
                editable={!submitting && !isLoading}
                accessibilityLabel="Verification code"
              />
            </>
          )}

          {!!(error || mfaError) && (
            <View
              style={[
                styles.errorBox,
                {
                  borderColor: `${colors.danger}4D`,
                  backgroundColor: `${colors.danger}14`,
                },
              ]}
              accessibilityLiveRegion="polite"
            >
              <IconSymbol
                name="alert-circle"
                size={18}
                color={colors.danger}
              />
              <AppText
                variant="error"
                style={[styles.errorText, { color: colors.danger }]}
              >
                {error || mfaError}
              </AppText>
            </View>
          )}

          <AppButton
            icon={mfaStep ? "key-round" : "lock-keyhole"}
            title={buttonTitle}
            titleColor={colors.primaryForeground}
            loading={submitting || isLoading}
            disabled={!canSubmit || submitting || isLoading || retryAfterSeconds > 0}
            onPress={mfaStep ? handleMfaVerify : handleLogin}
            style={[
              styles.submitButton,
              { backgroundColor: colors.primary },
            ]}
          />

          {mfaStep && (
            <Pressable
              style={styles.linkButton}
              onPress={resetMfa}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Use a different account"
            >
              <AppText
                variant="small"
                style={[styles.linkText, { color: colors.primary }]}
              >
                Use a different account
              </AppText>
            </Pressable>
          )}

          <View style={styles.securityNote}>
            <IconSymbol
              name="shield-check"
              size={16}
              color={colors.textAccent}
            />
            <AppText
              variant="tiny"
              style={[styles.securityText, { color: colors.textMuted }]}
            >
              Secure OolaEdNerve access
            </AppText>
          </View>

        </View>
        <AppText variant="tiny" style={styles.footer}>
          © 2026 Oola Systems. All rights reserved.
        </AppText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 76,
    paddingBottom: 28,
    flexGrow: 1,
    justifyContent: "center",
  },
  themeToggle: {
    position: "absolute",
    top: 14,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  card: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 5,
  },
  accentBar: {
    position: "absolute",
    top: 0,
    left: 24,
    right: 24,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  brandHeader: {
    minHeight: 72,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  brandDivider: {
    height: StyleSheet.hairlineWidth,
    width: "100%",
    marginBottom: 24,
  },
  cardTitle: { marginBottom: 8 },
  cardSubtitle: { marginBottom: 22, lineHeight: 21 },
  field: { position: "relative", marginBottom: 16 },
  fieldLabel: { marginBottom: 8, marginTop: 4 },
  fieldIcon: {
    position: "absolute",
    left: 14,
    top: 16,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  input: {
    height: 54,
    minHeight: 54,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  inputWithIcon: { paddingLeft: 46 },
  inputWithAction: { paddingRight: 50 },
  eyeButton: {
    position: "absolute",
    right: 8,
    top: 12,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    zIndex: 1,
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
    borderWidth: 1,
  },
  errorText: { flex: 1, marginTop: 0 },
  submitButton: {
    marginTop: 8,
    minHeight: 56,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  linkButton: { alignSelf: "center", marginTop: 10, paddingVertical: 6 },
  linkText: { fontWeight: "600" },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 22,
    paddingTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(140, 163, 181, 0.35)",
  },
  securityText: { fontSize: 12 },
  footer: {
    textAlign: "center",
    marginTop: 20,
    paddingHorizontal: 8,
  },
});
