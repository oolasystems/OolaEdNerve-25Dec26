
import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { useInstitutionProfile } from "@/modules/institution/hooks/use-institution";
import { IconSymbol } from "@/components/ui/icon-symbol";

export default function InstitutionDashboardScreen() {
  const colors = useAppColors();
  const { data: profile, isLoading, error } = useInstitutionProfile();

  const statCardStyle = {
    flex: 1,
    minWidth: 160,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
  } as ViewStyle;

  const statIconStyle = {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: colors.accent,
  } as ViewStyle;

  if (isLoading) {
    return (
      <InstitutionAdminPage
        title="Dashboard"
        subtitle="Institution overview"
        icon="layout-dashboard"
      >
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>
            Loading dashboard...
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (error) {
    return (
      <InstitutionAdminPage
        title="Dashboard"
        subtitle="Institution overview"
        icon="layout-dashboard"
      >
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>
            Unable to load dashboard.
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  return (
    <InstitutionAdminPage
      title="Dashboard"
      subtitle="Institution overview and quick actions"
      icon="layout-dashboard"
    >
      <View style={styles.statsGrid}>
        <View style={[styles.statCardContainer, statCardStyle]}>
          <View style={[styles.statIconContainer, statIconStyle]}>
            <IconSymbol name="building-2" size={24} color={colors.primary} />
          </View>
          <AppText variant="label" style={[styles.statLabel, { color: colors.textMuted }]}>
            Institution
          </AppText>
          <AppText variant="h4" style={[styles.statValue, { color: colors.text }]}>
            {profile?.name ?? "—"}
          </AppText>
          <AppText variant="muted" style={[styles.statCaption, { color: colors.textMuted }]}>
            {profile?.code ?? "—"}
          </AppText>
        </View>
        <View style={[styles.statCardContainer, statCardStyle]}>
          <View style={[styles.statIconContainer, statIconStyle]}>
            <IconSymbol name="users" size={24} color={colors.primary} />
          </View>
          <AppText variant="label" style={[styles.statLabel, { color: colors.textMuted }]}>
            Users
          </AppText>
          <AppText variant="h4" style={[styles.statValue, { color: colors.text }]}>
            —
          </AppText>
          <AppText variant="muted" style={[styles.statCaption, { color: colors.textMuted }]}>
            Institution users
          </AppText>
        </View>
        <View style={[styles.statCardContainer, statCardStyle]}>
          <View style={[styles.statIconContainer, statIconStyle]}>
            <IconSymbol name="shield-check" size={24} color={colors.primary} />
          </View>
          <AppText variant="label" style={[styles.statLabel, { color: colors.textMuted }]}>
            Security
          </AppText>
          <AppText variant="h4" style={[styles.statValue, { color: colors.text }]}>
            —
          </AppText>
          <AppText variant="muted" style={[styles.statCaption, { color: colors.textMuted }]}>
            Alerts & sessions
          </AppText>
        </View>
        <View style={[styles.statCardContainer, statCardStyle]}>
          <View style={[styles.statIconContainer, statIconStyle]}>
            <IconSymbol name="key-round" size={24} color={colors.primary} />
          </View>
          <AppText variant="label" style={[styles.statLabel, { color: colors.textMuted }]}>
            Access
          </AppText>
          <AppText variant="h4" style={[styles.statValue, { color: colors.text }]}>
            —
          </AppText>
          <AppText variant="muted" style={[styles.statCaption, { color: colors.textMuted }]}>
            Roles & assignments
          </AppText>
        </View>
      </View>
    </InstitutionAdminPage>
  );
}

const styles = StyleSheet.create({
  loading: {
    paddingTop: 60,
    alignItems: "center",
  },
  empty: {
    paddingTop: 60,
    alignItems: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statCardContainer: {
    marginBottom: 12,
  },
  statIconContainer: {
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 4,
  },
  statCaption: {
    fontSize: 11,
  },
});
