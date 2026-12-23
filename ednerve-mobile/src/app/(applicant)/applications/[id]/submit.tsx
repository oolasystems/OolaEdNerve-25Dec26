
import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { applicantService } from "@/services/applicant-service";

export default function ApplicationSubmitScreen() {
  const { token } = useApplicantAuth();
  const colors = useAppColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();

  const id = Number(params.id);

  const submitMutation = useMutation({
    mutationFn: () => applicantService.submitApplication(token!, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applicant", "applications"] });
      queryClient.invalidateQueries({ queryKey: ["applicant", "applications", id] });
    },
  });

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <View style={styles.iconContainer}>
          <IconSymbol name="arrow-up-right" size={32} color={colors.primary} />
        </View>
        <AppText variant="h2" style={styles.title}>
          Submit Application
        </AppText>
        <AppText variant="body" style={styles.description}>
          Once submitted, your application will be under review. You will not be
          able to edit draft fields after submission.
        </AppText>

        <View style={styles.declaration}>
          <AppText variant="label" style={styles.declarationTitle}>
            Declaration
          </AppText>
          <AppText variant="body" style={styles.declarationText}>
            I declare that the information provided in this application is true
            and correct to the best of my knowledge and belief.
          </AppText>
        </View>

        <AppButton
          title="Submit Application"
          loading={submitMutation.isPending}
          onPress={() => submitMutation.mutate()}
          style={styles.submitButton}
        />

        {submitMutation.isSuccess && (
          <View style={styles.success}>
            <IconSymbol name="check" size={32} color="#2e7d32" />
            <AppText variant="bodyBold" style={styles.successTitle}>
              Application Submitted
            </AppText>
            <AppText variant="muted" style={styles.successText}>
              Your application is now under review.
            </AppText>
          </View>
        )}

        <AppButton
          title="Back to Application"
          variant="small"
          style={styles.backButton}
          onPress={() => (router.push as (path: string) => void)(`/apply/applications/${id}`)}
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
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    minHeight: "100%",
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "#e3f2fd",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  description: {
    fontSize: 13,
    color: "#666666",
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 20,
  },
  declaration: {
    marginBottom: 20,
  },
  declarationTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#333333",
    marginBottom: 8,
  },
  declarationText: {
    fontSize: 13,
    color: "#1a1a1a",
    lineHeight: 20,
    marginBottom: 0,
  },
  submitButton: {
    marginTop: 8,
  },
  success: {
    alignItems: "center",
    paddingVertical: 24,
    backgroundColor: "#e8f5e9",
    borderRadius: 12,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 4,
  },
  successText: {
    fontSize: 13,
    color: "#2e7d32",
    marginBottom: 0,
  },
  backButton: {
    marginTop: 12,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
});
