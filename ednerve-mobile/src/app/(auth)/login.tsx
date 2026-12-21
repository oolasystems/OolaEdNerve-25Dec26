import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { useAuth } from "@/contexts/auth-context";
import { AppText } from "@/components/ui/app-text";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAppColors } from "@/hooks/use-app-colors";

export default function LoginScreen() {
  const { login, isLoading, completeMfa } = useAuth();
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

  React.useEffect(() => {
    if (retryAfterSeconds <= 0) return;
    const timer = setTimeout(
      () => setRetryAfterSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [retryAfterSeconds]);

  const handleLogin = async () => {
    const normalizedEmail = email.trim();
    if (
      submitLock.current ||
      submitting ||
      isLoading ||
      retryAfterSeconds > 0 ||
      !normalizedEmail ||
      !password
    ) {
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setError("");

    try {
      const result = await login(normalizedEmail, password);
      if (result.mfa_required && result.mfa_token) {
        setMfaToken(result.mfa_token);
        setMfaStep(true);
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.message;
      if (status === 429) {
        const retryHeader = Number(err?.response?.headers?.["retry-after"]);
        setRetryAfterSeconds(
          Number.isFinite(retryHeader) && retryHeader > 0
            ? Math.ceil(retryHeader)
            : 180,
        );
        setError("Too many login attempts. Please wait before trying again.");
      } else {
        setError(
          serverMessage || err?.message || "Unable to sign in. Please try again.",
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
        err?.response?.data?.message ||
          err?.message ||
          "Unable to verify the code. Please try again.",
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const canSubmit = mfaStep
    ? mfaCode.trim().length === 6
    : email.trim().length > 0 && password.length > 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.brandHeader}>
          <View style={styles.brandMark}>
            <View style={styles.brandDot} />
            <View style={styles.brandDotAccent} />
          </View>
          <AppText variant="h2" style={styles.brandName}>OolaEdNerve</AppText>
          <AppText variant="subtitle" style={styles.brandTagline}>
            Higher Education ERP
          </AppText>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <AppText variant="h4" style={styles.cardTitle}>
            {mfaStep ? "Verify your identity" : "Welcome back"}
          </AppText>
          <AppText variant="small" style={styles.cardSubtitle}>
            {mfaStep
              ? "Enter the verification code sent to your device"
              : "Sign in to your institution account"}
          </AppText>

          {!mfaStep ? (
            <>
              <AppInput
                style={styles.input}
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
                autoComplete="off"
                textContentType="emailAddress"
                returnKeyType="next"
                editable={!submitting && !isLoading}
                accessibilityLabel="Email address"
              />

              <View style={styles.passwordWrapper}>
                <AppInput
                  style={[styles.input, styles.passwordInput]}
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
                  autoComplete="off"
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
                  accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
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
            <AppInput
              style={styles.input}
              value={mfaCode}
              onChangeText={setMfaCode}
              placeholder="6-digit code"
              keyboardType="number-pad"
              maxLength={6}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!submitting && !isLoading}
              accessibilityLabel="Verification code"
            />
          )}

          {!!(error || mfaError) && (
            <AppText variant="error" style={styles.errorText}>
              {error || mfaError}
            </AppText>
          )}

          <AppButton
            title={
              submitting || isLoading
                ? "Signing in..."
                : mfaStep
                  ? "Verify"
                  : retryAfterSeconds > 0
                    ? `Try again in ${retryAfterSeconds}s`
                    : "Sign in"
            }
            titleColor={colors.primaryForeground}
            loading={submitting || isLoading}
            disabled={!canSubmit || submitting || isLoading || retryAfterSeconds > 0}
            onPress={mfaStep ? handleMfaVerify : handleLogin}
            style={[
              styles.submitButton,
              { backgroundColor: colors.primary },
            ]}
          />
        </View>

        <AppText variant="tiny" style={styles.footer}>
          © Oola Systems — All rights reserved
        </AppText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 32,
    flexGrow: 1,
    justifyContent: "center",
  },
  brandHeader: { alignItems: "center", marginBottom: 32 },
  brandMark: { flexDirection: "row", gap: 6, marginBottom: 16 },
  brandDot: {
    width: 14, height: 14, borderRadius: 4,
    backgroundColor: "#0BE0E7", transform: [{ rotate: "45deg" }],
  },
  brandDotAccent: {
    width: 14, height: 14, borderRadius: 4,
    backgroundColor: "#0BE0E7", transform: [{ rotate: "45deg" }],
  },
  brandName: { fontWeight: "800", letterSpacing: -0.5, marginBottom: 4 },
  brandTagline: { fontSize: 13, letterSpacing: 2, textTransform: "uppercase" },
  card: {
    borderRadius: 14, borderWidth: 1,
    paddingHorizontal: 20, paddingTop: 24, paddingBottom: 24,
    shadowColor: "#000000", shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16, shadowRadius: 18, elevation: 5,
  },
  cardTitle: { marginBottom: 6 },
  cardSubtitle: { marginBottom: 22 },
  input: {
    marginBottom: 14, height: 52, minHeight: 52,
    borderRadius: 9, borderWidth: 1,
    paddingHorizontal: 14, fontSize: 16,
  },
  passwordWrapper: { position: "relative", marginBottom: 14 },
  passwordInput: { marginBottom: 0, paddingRight: 48 },
  eyeButton: { position: "absolute", right: 12, top: 14, padding: 4 },
  errorText: { marginBottom: 12, textAlign: "center" },
  submitButton: {
    marginTop: 6, borderRadius: 9, minHeight: 54,
    alignItems: "center", justifyContent: "center",
  },
  footer: { textAlign: "center", marginTop: 28 },
});
