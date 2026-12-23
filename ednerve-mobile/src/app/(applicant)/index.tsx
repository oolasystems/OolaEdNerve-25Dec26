
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { StatusBadge } from "@/modules/students/components/student-ui";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { applicantService } from "@/services/applicant-service";

export default function ApplicantDashboard() {
  const { user, token, logout } = useApplicantAuth();
  const colors = useAppColors();
  const router = useRouter();

  const institution = user?.institution?.name || "Your institution";

  const { data: intakes, isLoading: intakesLoading } = useQuery({
    queryKey: queryKeys.applicant.intakes,
    queryFn: () => applicantService.getIntakes(token!),
    enabled: Boolean(token),
  });

  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: queryKeys.applicant.applications,
    queryFn: () => applicantService.getApplications(token!),
    enabled: Boolean(token),
  });

  const loading = intakesLoading || appsLoading;

  if (loading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading…</AppText>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.welcome, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.welcomeMark, { backgroundColor: colors.accent }]}>
          <IconSymbol name="graduation-cap" size={27} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle" style={styles.institution}>
            {institution}
          </AppText>
          <AppText variant="h2" style={styles.greeting}>
            Applicant Portal
          </AppText>
          <AppText variant="muted" style={styles.subtitleText}>
            Track your applications and apply for new programmes.
          </AppText>
        </View>
        <Pressable onPress={logout} style={styles.logoutBtn}>
          <AppText variant="tiny" style={styles.logoutText}>
            Sign Out
          </AppText>
        </Pressable>
      </View>

      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          Open Admissions
        </AppText>

        {(intakes ?? []).length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="calendar" size={32} color={colors.textMuted} />
            <AppText variant="body" style={styles.emptyText}>
              No open admissions at the moment.
            </AppText>
          </View>
        ) : (
          (intakes ?? []).map((intake) => (
            <Pressable key={intake.id} onPress={() => {
              (router.push as (path: string) => void)(`/apply/intakes/${intake.id}`);
            }} style={styles.intakeCard}>
              <View style={styles.intakeHeader}>
                <View>
                  <AppText variant="bodyBold" style={styles.intakeName}>
                    {intake.name}
                  </AppText>
                  <AppText variant="small" style={styles.intakeProgramme}>
                    {intake.programme?.name || "Programme"}
                    {intake.programme?.code ? ` · ${intake.programme.code}` : ""}
                  </AppText>
                </View>
                <View style={styles.intakeMeta}>
                  <AppText variant="tiny" style={styles.intakeDate}>
                    {intake.open_date} – {intake.close_date}
                  </AppText>
                  {intake.application_fee != null && intake.application_fee > 0 ? (
                    <AppText variant="tiny" style={styles.intakeFee}>
                      Fee: ₹{intake.application_fee}
                    </AppText>
                  ) : null}
                </View>
              </View>
              <View style={styles.intakeFooter}>
                <AppText variant="label" style={styles.seatsLabel}>
                  Seats Remaining
                </AppText>
                <AppText variant="h3" style={styles.seatsCount}>
                  {intake.seats_remaining}
                </AppText>
                <AppButton
                  title="Apply"
                  icon="plus"
                  style={styles.applyButton}
                  onPress={() => {
                    (router.push as (path: string) => void)(`/apply/applications/new?intake_id=${intake.id}`);
                  }}
                />
              </View>
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          My Applications
        </AppText>

        {(applications ?? []).length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="file-text" size={32} color={colors.textMuted} />
            <AppText variant="body" style={styles.emptyText}>
              No applications yet. Apply for a programme above.
            </AppText>
          </View>
        ) : (
          (applications ?? []).map((app) => (
            <Pressable key={app.id} onPress={() => {
              (router.push as (path: string) => void)(`/apply/applications/${app.id}`);
            }} style={styles.appCard}>
              <View style={styles.appHeader}>
                <View>
                  <AppText variant="bodyBold" style={styles.appProgramme}>
                    {app.programme || "Application"}
                  </AppText>
                  <AppText variant="small" style={styles.appNumber}>
                    {app.application_number}
                  </AppText>
                </View>
                <StatusBadge status={app.status} />
              </View>
              <View style={styles.appMeta}>
                <AppText variant="tiny" style={styles.appLabel}>
                  Intake
                </AppText>
                <AppText variant="body" style={styles.appValue}>
                  {app.intake || "—"}
                </AppText>
                <AppText variant="tiny" style={styles.appLabel}>
                  Session
                </AppText>
                <AppText variant="body" style={styles.appValue}>
                  {app.academic_session || "—"}
                </AppText>
                <AppText variant="tiny" style={styles.appLabel}>
                  Fee Paid
                </AppText>
                <AppText variant="body" style={styles.appValue}>
                  {app.application_fee_paid ? "Yes" : "No"}
                </AppText>
              </View>
              <View style={styles.appUpdated}>
                <AppText variant="tiny" style={styles.appUpdatedText}>
                  Updated {app.updated_at ? new Date(app.updated_at).toLocaleDateString() : "—"}
                </AppText>
              </View>
            </Pressable>
          ))
        )}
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
  welcome: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 20,
  },
  welcomeMark: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  institution: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666666",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  greeting: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 13,
    color: "#666666",
  },
  logoutBtn: {
    marginLeft: 12,
    padding: 6,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#e53935",
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#333333",
    marginBottom: 12,
  },
  intakeCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  intakeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  intakeName: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  intakeProgramme: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 0,
  },
  intakeMeta: {
    flexDirection: "column",
    alignItems: "flex-end",
  },
  intakeDate: {
    fontSize: 12,
    color: "#666666",
    marginBottom: 4,
  },
  intakeFee: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2e7d32",
    marginBottom: 0,
  },
  intakeFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  seatsLabel: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    color: "#666666",
  },
  seatsCount: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1a1a1a",
  },
  applyButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 13,
    color: "#666666",
    marginTop: 8,
  },
  appCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  appHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  appProgramme: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  appNumber: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 0,
  },
  appMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 12,
  },
  appLabel: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    color: "#666666",
  },
  appValue: {
    fontSize: 13,
    color: "#1a1a1a",
    marginBottom: 0,
  },
  appUpdated: {
    alignItems: "flex-end",
  },
  appUpdatedText: {
    fontSize: 11,
    color: "#666666",
  },
});
