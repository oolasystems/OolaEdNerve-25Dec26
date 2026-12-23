
import React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { applicantService } from "@/services/applicant-service";
import { UpdateApplicantProfileInput } from "@/types/applicant";

export default function ApplicantProfileScreen() {
  const { token, user } = useApplicantAuth();
  const colors = useAppColors();

  const [fullName, setFullName] = React.useState(user?.full_name ?? "");
  const [mobile, setMobile] = React.useState(user?.mobile ?? "");
  const [mobileCountryCode, setMobileCountryCode] = React.useState(user?.mobile_country_code ?? "+91");
  const [error, setError] = React.useState("");
  const [success, setSuccess] = React.useState("");

  const { data: profile, isLoading } = useQuery({
    queryKey: queryKeys.applicant.profile,
    queryFn: () => applicantService.getProfile(token!),
    enabled: Boolean(token),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateApplicantProfileInput) =>
      applicantService.updateProfile(token!, payload),
    onSuccess: (res) => {
      setSuccess("Profile updated successfully.");
      setFullName(res.applicant.full_name);
      setMobile(res.applicant.mobile ?? "");
      setMobileCountryCode(res.applicant.mobile_country_code ?? "+91");
    },
    onError: (err: unknown) => {
      setError(
        err instanceof Error ? err.message : "Failed to update profile.",
      );
    },
  });

  const handleUpdate = () => {
    setError("");
    setSuccess("");
    updateMutation.mutate({
      full_name: fullName.trim(),
      mobile_country_code: mobileCountryCode || null,
      mobile: mobile.trim() || null,
    });
  };

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading profile…</AppText>
      </ScrollView>
    );
  }

  const p = profile ?? user;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          My Profile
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
        <View style={styles.avatar}>
          <IconSymbol name="user" size={40} color={colors.textMuted} />
        </View>
        <AppText variant="bodyBold" style={styles.name}>
          {p?.full_name || "—"}
        </AppText>
        <AppText variant="muted" style={styles.email}>
          {p?.email || "—"}
        </AppText>

        <AppText variant="label" style={styles.label}>
          Institution
        </AppText>
        <AppText variant="body" style={styles.value}>
          {p?.institution?.name || "—"}
        </AppText>

        <AppText variant="label" style={[styles.label, { marginTop: 16 }]}>
          Full Name
        </AppText>
        <AppInput
          value={fullName}
          onChangeText={setFullName}
          placeholder="Full name"
          autoComplete="name"
          autoCapitalize="words"
        />

        <AppText variant="label" style={[styles.label, { marginTop: 16 }]}>
          Mobile Number
        </AppText>
        <AppInput
          value={mobile}
          onChangeText={setMobile}
          placeholder="Mobile number"
          keyboardType="phone-pad"
          autoComplete="tel"
        />

        <AppButton
          title="Update Profile"
          loading={updateMutation.isPending}
          onPress={handleUpdate}
          style={styles.updateButton}
        />
      </View>

      <View style={styles.actions}>
        <AppButton
          title="Sign Out"
          variant="small"
          style={styles.signoutButton}
          onPress={() => {
            // Sign out handled by auth context
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    minHeight: "100%",
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 0,
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    alignItems: "center",
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#e3f2fd",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  name: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 4,
  },
  email: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#333333",
    marginTop: 16,
    marginBottom: 8,
    alignSelf: "flex-start",
  },
  value: {
    fontSize: 13,
    color: "#1a1a1a",
    marginBottom: 0,
    alignSelf: "flex-start",
  },
  updateButton: {
    marginTop: 16,
    width: "100%",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginTop: 16,
  },
  signoutButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#e0e0e0",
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
});
