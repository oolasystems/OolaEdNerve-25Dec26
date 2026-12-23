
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
import { applicantService } from "@/services/applicant-service";
import { useTheme } from "@/contexts/theme-context";
import {
  getApiErrorMessage,
  getApiErrorStatus,
} from "@/lib/api-error";
import { useAppColors } from "@/hooks/use-app-colors";
import { useRouter, useLocalSearchParams } from "expo-router";

const MIN_ATTEMPT_GAP_MS = 800;

export default function ApplicantSetPasswordScreen() {
  const { theme, toggle } = useTheme();
  const colors = useAppColors();
  const router = useRouter();
  const params = useLocalSearchParams<{
    email?: string;
    institution_code?: string;
    setup_token?: string;
  }>();

  const [institutionCode, setInstitutionCode] = React.useState(
    params.institution_code ?? "",
  );
  const [email, setEmail] = React.useState(params.email ?? "");
  const [setupToken, setSetupToken] = React.useState(params.setup_token ?? "");
  const [password, setPassword] = React.useState("");
  const [passwordConfirmation, setPasswordConfirmation] = React.useState("");
  const [passwordVisible, setPasswordVisible] = React.useState(false);
  const [confirmVisible, setConfirmVisible] = React.useState(false);
  const [error, setError] = React.useState("");
  const [success, setSuccess] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const submitLock = React.useRef(false);
  const lastSubmitAt = React.useRef(0);

  const handleSubmit = async () => {
    if (submitLock.current) return;
    const now = Date.now();
    if (now - lastSubmitAt.current < MIN_ATTEMPT_GAP_MS) return;
    lastSubmitAt.current = now;
    submitLock.current = true;

    setError("");
    setSuccess("");

    if (password !== passwordConfirmation) {
      setError("Password and confirmation do not match.");
      submitLock.current = false;
      return;
    }

    try {
      await applicantService.setPassword({
        institution_code: institutionCode.trim(),
        email: email.trim(),
        setup_token: setupToken.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });

      setSuccess("Password set successfully. You can now sign in.");
      setTimeout(() => {
        (router.push as (path: string) => void)("/apply/login");
      }, 1200);
    } catch (err: unknown) {
      const status = getApiErrorStatus(err);
      if (status === 429) {
        setError("Too many attempts. Please try again later.");
      } else {
        setError(getApiErrorMessage(err) || "Failed to set password.");
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brand}>
          <BrandLogo />
          <AppText variant="h2" style={styles.appTitle}>
            Set Password
          </AppText>
          <AppText variant="subtitle" style={styles.subtitle}>
            OolaEdNerve Admissions
          </AppText>
        </View>

        {error && (
          <View style={styles.error}>
            <AppText variant="error">{error}</AppText>
          </View>
        )}

        {success && (
          <View style={styles.success}>
            <AppText variant="body" style={styles.successText}>
              {success}
            </AppText>
          </View>
        )}

        <View style={styles.card}>
          <AppText variant="label" style={styles.label}>
            Institution Code
          </AppText>
          <AppInput
            value={institutionCode}
            onChangeText={setInstitutionCode}
            placeholder="e.g. OOLA"
            autoCapitalize="characters"
            autoComplete="off"
          />

          <AppText variant="label" style={[styles.label, { marginTop: 16 }]}>
            Email Address
          </AppText>
          <AppInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@college.edu"
            keyboardType="email-address"
            autoComplete="email"
            autoCapitalize="none"
          />

          <AppText variant="label" style={[styles.label, { marginTop: 16 }]}>
            Setup Token
          </AppText>
          <AppInput
            value={setupToken}
            onChangeText={setSetupToken}
            placeholder="64-character setup token"
            autoComplete="off"
          />

          <AppText variant="label" style={[styles.label, { marginTop: 16 }]}>
            New Password
          </AppText>
          <AppInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry={!passwordVisible}
            autoComplete="new-password"
          />
          <Pressable
            onPress={() => setPasswordVisible(!passwordVisible)}
            style={styles.visibilityToggle}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppText variant="tiny" style={styles.visibilityText}>
              {passwordVisible ? "Hide" : "Show"}
            </AppText>
          </Pressable>

          <AppText variant="label" style={[styles.label, { marginTop: 16 }]}>
            Confirm Password
          </AppText>
          <AppInput
            value={passwordConfirmation}
            onChangeText={setPasswordConfirmation}
            placeholder="••••••••"
            secureTextEntry={!confirmVisible}
            autoComplete="new-password"
          />
          <Pressable
            onPress={() => setConfirmVisible(!confirmVisible)}
            style={styles.visibilityToggle}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppText variant="tiny" style={styles.visibilityText}>
              {confirmVisible ? "Hide" : "Show"}
            </AppText>
          </Pressable>

          <AppButton
            title="Set Password"
            loading={submitting}
            onPress={handleSubmit}
            style={styles.button}
          />

          <View style={styles.divider}>
            <AppText variant="tiny">OR</AppText>
          </View>

          <AppButton
            title="Sign In"
            variant="small"
            onPress={() => (router.push as (path: string) => void)("/apply/login")}
            style={styles.secondaryButton}
          />
        </View>

        <AppText variant="tiny" style={styles.themeToggle}>
          {theme === "dark" ? "Light Mode" : "Dark Mode"}
        </AppText>
        <Pressable onPress={toggle} style={styles.themeTogglePressable}>
          <IconSymbol
            name={theme === "dark" ? "sun" : "moon-outline"}
            size={20}
            color={colors.textSecondary}
          />
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100%",
  },
  brand: {
    alignItems: "center",
    marginBottom: 24,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: "800",
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: "#666666",
    marginTop: 4,
  },
  card: {
    width: "100%",
    maxWidth: 400,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 8,
    color: "#333333",
  },
  error: {
    width: "100%",
    maxWidth: 400,
    marginBottom: 16,
    padding: 12,
    backgroundColor: "#fdecea",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#f5c6c6",
    alignItems: "center",
  },
  success: {
    width: "100%",
    maxWidth: 400,
    marginBottom: 16,
    padding: 12,
    backgroundColor: "#e8f5e9",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#c8e6c9",
    alignItems: "center",
  },
  successText: {
    fontSize: 13,
    color: "#2e7d32",
    textAlign: "center",
  },
  button: {
    marginTop: 20,
  },
  secondaryButton: {
    marginTop: 12,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
    width: "100%",
    maxWidth: 400,
  },
  visibilityToggle: {
    position: "absolute",
    right: 12,
    top: 12,
    padding: 4,
  },
  visibilityText: {
    fontSize: 12,
    color: "#666666",
  },
  themeToggle: {
    fontSize: 12,
    color: "#666666",
    marginTop: 16,
  },
  themeTogglePressable: {
    marginTop: 4,
    padding: 6,
  },
});
