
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
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useTheme } from "@/contexts/theme-context";
import {
  getApiErrorMessage,
  getApiErrorStatus,
} from "@/lib/api-error";
import { useAppColors } from "@/hooks/use-app-colors";
import { useRouter } from "expo-router";

const MIN_ATTEMPT_GAP_MS = 800;

export default function ApplicantLoginScreen() {
  const { login, applyLogin, isLoading } = useApplicantAuth();
  const { theme, toggle } = useTheme();
  const colors = useAppColors();
  const router = useRouter();

  const [institutionCode, setInstitutionCode] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [passwordVisible, setPasswordVisible] = React.useState(false);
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

    try {
      const response = await login(
        institutionCode.trim(),
        email.trim(),
        password,
      );
      await applyLogin(response);
      (router.push as (path: string) => void)("/apply");
    } catch (err: unknown) {
      const status = getApiErrorStatus(err);
      if (status === 429) {
        setError("Too many attempts. Please try again later.");
      } else {
        setError(getApiErrorMessage(err) || "Invalid institution, email or password.");
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return null;
  }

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
            OolaEdNerve Admissions
          </AppText>
          <AppText variant="subtitle" style={styles.subtitle}>
            Applicant Portal
          </AppText>
        </View>

        {error && (
          <View style={styles.error}>
            <AppText variant="error">{error}</AppText>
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
            Password
          </AppText>
          <AppInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry={!passwordVisible}
            autoComplete="current-password"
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

          <AppButton
            title="Sign In"
            loading={submitting}
            onPress={handleSubmit}
            style={styles.button}
          />

          <View style={styles.divider}>
            <AppText variant="tiny">OR</AppText>
          </View>

          <AppButton
            title="Create Account"
            variant="small"
            onPress={() => (router.push as (path: string) => void)("/apply/register")}
            style={styles.secondaryButton}
          />
        </View>

        <View style={styles.footer}>
          <AppText variant="small" style={styles.footerText}>
            Already have an account?
          </AppText>
          <AppText variant="link" onPress={() => (router.push as (path: string) => void)("/apply/login")}>
            Sign in
          </AppText>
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
  footer: {
    marginTop: 24,
    alignItems: "center",
  },
  footerText: {
    fontSize: 13,
    color: "#666666",
    marginRight: 6,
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
