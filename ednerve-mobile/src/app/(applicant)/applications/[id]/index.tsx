
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { StatusBadge } from "@/modules/students/components/student-ui";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { applicantService } from "@/services/applicant-service";

export default function ApplicationDetailScreen() {
  const { token } = useApplicantAuth();
  const colors = useAppColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();

  const id = Number(params.id);

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.applicant.application(id),
    queryFn: () => applicantService.getApplication(token!, id),
    enabled: Boolean(token) && Number.isFinite(id),
  });

  const app = data?.application;

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading application…</AppText>
      </ScrollView>
    );
  }

  if (error || !app) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="error">Application not found.</AppText>
        <AppButton
          title="Back to Applications"
          onPress={() => (router.push as (path: string) => void)("/apply")}
          style={styles.backButton}
        />
      </ScrollView>
    );
  }

  const hasPersonal =
    Boolean(app.first_name || app.last_name || app.dob || app.phone || app.address_line);
  const hasAddress =
    Boolean(app.address_line || app.city || app.state || app.pin_code);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.headerRow}>
          <View style={styles.iconContainer}>
            <IconSymbol name="file-text" size={24} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyBold" style={styles.appNumber}>
              {app.application_number}
            </AppText>
            <AppText variant="subtitle" style={styles.appProgramme}>
              {app.programme || "Programme"}
              {app.programme_code ? ` · ${app.programme_code}` : ""}
            </AppText>
          </View>
          <StatusBadge status={app.status} />
        </View>

        <View style={styles.divider} />

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <AppText variant="tiny" style={styles.metaLabel}>
              Intake
            </AppText>
            <AppText variant="body" style={styles.metaValue}>
              {app.intake || "—"}
            </AppText>
          </View>
          <View style={styles.metaItem}>
            <AppText variant="tiny" style={styles.metaLabel}>
              Session
            </AppText>
            <AppText variant="body" style={styles.metaValue}>
              {app.academic_session || "—"}
            </AppText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <AppText variant="tiny" style={styles.metaLabel}>
              Application Fee
            </AppText>
            <AppText variant="body" style={styles.metaValue}>
              {app.application_fee_paid ? "Paid" : "Pending"}
            </AppText>
          </View>
          <View style={styles.metaItem}>
            <AppText variant="tiny" style={styles.metaLabel}>
              Last Updated
            </AppText>
            <AppText variant="body" style={styles.metaValue}>
              {app.updated_at ? new Date(app.updated_at).toLocaleDateString() : "—"}
            </AppText>
          </View>
        </View>

        {hasPersonal && (
          <View style={styles.personalSection}>
            <View style={styles.divider} />
            <AppText variant="label" style={styles.sectionTitle}>
              Personal Details
            </AppText>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <AppText variant="tiny" style={styles.metaLabel}>
                  Name
                </AppText>
                <AppText variant="body" style={styles.metaValue}>
                  {[
                    app.first_name,
                    app.middle_name,
                    app.last_name,
                  ].filter(Boolean).join(" ") || "—"}
                </AppText>
              </View>
              <View style={styles.metaItem}>
                <AppText variant="tiny" style={styles.metaLabel}>
                  Date of Birth
                </AppText>
                <AppText variant="body" style={styles.metaValue}>
                  {app.dob || "—"}
                </AppText>
              </View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <AppText variant="tiny" style={styles.metaLabel}>
                  Phone
                </AppText>
                <AppText variant="body" style={styles.metaValue}>
                  {app.phone || "—"}
                </AppText>
              </View>
            </View>
          </View>
        )}

        {hasAddress && (
          <View style={styles.addressSection}>
            <View style={styles.divider} />
            <AppText variant="label" style={styles.sectionTitle}>
              Correspondence Address
            </AppText>
            <View style={styles.metaRow}>
              <View style={[styles.metaItem, { flex: 1 }]}>
                <AppText variant="tiny" style={styles.metaLabel}>
                  Address
                </AppText>
                <AppText variant="body" style={styles.metaValue}>
                  {app.address_line || "—"}
                </AppText>
              </View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <AppText variant="tiny" style={styles.metaLabel}>
                  City
                </AppText>
                <AppText variant="body" style={styles.metaValue}>
                  {app.city || "—"}
                </AppText>
              </View>
              <View style={styles.metaItem}>
                <AppText variant="tiny" style={styles.metaLabel}>
                  State / PIN
                </AppText>
                <AppText variant="body" style={styles.metaValue}>
                  {[app.state, app.pin_code].filter(Boolean).join(" ") || "—"}
                </AppText>
              </View>
            </View>
          </View>
        )}

        <View style={styles.actions}>
          <AppButton
            title="View & Complete Form"
            icon="file-text"
            style={styles.actionButton}
            onPress={() => (router.push as (path: string) => void)(`/apply/applications/${app.id}/form`)}
          />
          <AppButton
            title="Upload Documents"
            icon="plus-circle"
            variant="small"
            style={styles.actionButtonSecondary}
            onPress={() => (router.push as (path: string) => void)(`/apply/applications/${app.id}/documents`)}
          />
          {app.status === "draft" && (
            <AppButton
              title="Submit Application"
              icon="arrow-up-right"
              style={styles.submitButton}
              onPress={() => (router.push as (path: string) => void)(`/apply/applications/${app.id}/submit`)}
            />
          )}
        </View>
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
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#e3f2fd",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  appNumber: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 2,
  },
  appProgramme: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 0,
  },
  divider: {
    height: 1,
    backgroundColor: "#e0e0e0",
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 12,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    color: "#666666",
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 13,
    color: "#1a1a1a",
    marginBottom: 0,
  },
  personalSection: {
    marginTop: 8,
  },
  addressSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#333333",
    marginBottom: 8,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
  actionButtonSecondary: {
    flex: 1,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  submitButton: {
    marginTop: 8,
  },
  backButton: {
    marginTop: 16,
  },
});
