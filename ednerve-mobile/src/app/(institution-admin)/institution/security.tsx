
import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import {
  useInstitutionSecurityAlerts,
  useAcknowledgeSecurityAlert,
} from "@/modules/institution/hooks/use-institution";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";

export default function InstitutionSecurityScreen() {
  const colors = useAppColors();
  const {
    data: alerts,
    isLoading,
    error,
  } = useInstitutionSecurityAlerts();
  const acknowledgeAlert = useAcknowledgeSecurityAlert();

  const handleAcknowledge = (id: number) => {
    acknowledgeAlert.mutate(id);
  };

  if (isLoading) {
    return (
      <InstitutionAdminPage
        title="Security & Access"
        subtitle="Review security alerts and active sessions"
        icon="shield-check"
      >
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>
            Loading security alerts...
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (error) {
    return (
      <InstitutionAdminPage
        title="Security & Access"
        subtitle="Review security alerts and active sessions"
        icon="shield-check"
      >
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>
            Unable to load security alerts.
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  const unreadAlerts = alerts?.filter((a) => !a.acknowledged_at) ?? [];

  const alertCardStyle: ViewStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    backgroundColor: colors.surface,
  };

  const alertItemStyle = (severity: string | undefined): ViewStyle => ({
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor:
      severity === "high"
        ? colors.danger
        : severity === "medium"
          ? colors.warning
          : colors.info,
  });

  return (
    <InstitutionAdminPage
      title="Security & Access"
      subtitle="Review security alerts and active sessions"
      icon="shield-check"
    >
      <View style={[styles.alertCardContainer, alertCardStyle]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          Security Alerts
        </AppText>
        {unreadAlerts.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="shield-check" size={32} color={colors.success} />
            <AppText
              variant="body"
              style={[styles.emptyText, { color: colors.textSecondary }]}
            >
              No unacknowledged security alerts.
            </AppText>
          </View>
        ) : (
          <View style={styles.alertsList}>
            {unreadAlerts.map((alert) => (
              <View
                key={alert.id}
                style={[
                  styles.alertItemContainer,
                  alertItemStyle(alert.severity),
                ]}
              >
                <View style={styles.alertContent}>
                  <AppText
                    variant="bodyBold"
                    style={[styles.alertTitle, { color: colors.text }]}
                  >
                    {alert.title}
                  </AppText>
                  <AppText
                    variant="muted"
                    style={[styles.alertMeta, { color: colors.textMuted }]}
                  >
                    {alert.alert_type} ·
                    {new Date(alert.occurred_at).toLocaleDateString()}
                  </AppText>
                  <AppText
                    variant="body"
                    style={[styles.alertMessage, { color: colors.textSecondary }]}
                  >
                    {alert.message}
                  </AppText>
                </View>
                <AppButton
                  title="Acknowledge"
                  variant="small"
                  loading={acknowledgeAlert.isPending}
                  onPress={() => handleAcknowledge(alert.id)}
                  style={styles.ackButton}
                />
              </View>
            ))}
          </View>
        )}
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
  alertCardContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 12,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
  },
  alertsList: {
    gap: 12,
  },
  alertItemContainer: {
    marginBottom: 8,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 4,
  },
  alertMeta: {
    fontSize: 11,
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 13,
    lineHeight: 18,
  },
  ackButton: {
    alignSelf: "flex-start",
    minHeight: 36,
    paddingHorizontal: 12,
  },
});
