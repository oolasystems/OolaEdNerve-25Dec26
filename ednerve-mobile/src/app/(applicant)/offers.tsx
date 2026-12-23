
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { StatusBadge } from "@/modules/students/components/student-ui";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { applicantService } from "@/services/applicant-service";

export default function ApplicantOffersScreen() {
  const { token } = useApplicantAuth();
  const colors = useAppColors();

  const { data: offers, isLoading } = useQuery({
    queryKey: queryKeys.applicant.offers,
    queryFn: () => applicantService.getOffers(token!),
    enabled: Boolean(token),
  });

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading offers…</AppText>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          Admission Offers
        </AppText>
        <AppText variant="subtitle" style={styles.subtitle}>
          View and respond to admission offers.
        </AppText>
      </View>

      {(offers ?? []).length === 0 ? (
        <View style={styles.emptyState}>
          <IconSymbol name="award" size={32} color={colors.textMuted} />
          <AppText variant="body" style={styles.emptyText}>
            No admission offers at the moment.
          </AppText>
        </View>
      ) : (
        (offers ?? []).map((offer) => (
          <View key={offer.id} style={styles.offerCard}>
            <View style={styles.offerHeader}>
              <View>
                <AppText variant="bodyBold" style={styles.offerProgramme}>
                  {offer.programme || "Programme"}
                </AppText>
                <AppText variant="small" style={styles.offerIntake}>
                  {offer.intake || "—"} · {offer.application_number}
                </AppText>
              </View>
              <StatusBadge status={offer.status} />
            </View>
            <View style={styles.offerMeta}>
              <AppText variant="tiny" style={styles.metaLabel}>
                Status
              </AppText>
              <AppText variant="body" style={styles.metaValue}>
                {offer.status.replace(/_/g, " ")}
              </AppText>
              {offer.respond_by && (
                <>
                  <AppText variant="tiny" style={styles.metaLabel}>
                    Respond By
                  </AppText>
                  <AppText variant="body" style={styles.metaValue}>
                    {new Date(offer.respond_by).toLocaleDateString()}
                  </AppText>
                </>
              )}
            </View>
          </View>
        ))
      )}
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
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 13,
    color: "#666666",
    marginTop: 8,
  },
  offerCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  offerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  offerProgramme: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  offerIntake: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 0,
  },
  offerMeta: {
    flexDirection: "row",
    gap: 16,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
    color: "#666666",
  },
  metaValue: {
    fontSize: 13,
    color: "#1a1a1a",
    marginBottom: 0,
  },
});
