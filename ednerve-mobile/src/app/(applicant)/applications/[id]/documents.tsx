
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { applicantService } from "@/services/applicant-service";

export default function ApplicationDocumentsScreen() {
  const { token } = useApplicantAuth();
  const colors = useAppColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();

  const id = Number(params.id);

  const { data: form, isLoading } = useQuery({
    queryKey: queryKeys.applicant.form(id),
    queryFn: () => applicantService.getForm(token!, id),
    enabled: Boolean(token) && Number.isFinite(id),
  });

  const documents = form?.documents ?? [];

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading documents…</AppText>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          Documents
        </AppText>
        <AppText variant="subtitle" style={styles.subtitle}>
          Upload supporting documents for your application.
        </AppText>
      </View>

      <View style={styles.card}>
        <AppButton
          title="Upload Document"
          icon="plus-circle"
          style={styles.uploadButton}
          onPress={() => {
            (router.push as (path: string) => void)(`/apply/applications/${id}/documents/upload`);
          }}
        />
      </View>

      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          Uploaded Documents
        </AppText>

        {documents.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="file-text" size={32} color={colors.textMuted} />
            <AppText variant="body" style={styles.emptyText}>
              No documents uploaded yet.
            </AppText>
          </View>
        ) : (
          documents.map((doc) => (
            <View key={doc.id} style={styles.docRow}>
              <View style={styles.docInfo}>
                <IconSymbol name="file-text" size={20} color={colors.textSecondary} />
                <View style={styles.docText}>
                  <AppText variant="body" style={styles.docName}>
                    {doc.original_filename}
                  </AppText>
                  <AppText variant="tiny" style={styles.docType}>
                    {doc.document_type} · {doc.verification_status}
                  </AppText>
                </View>
              </View>
              <View style={styles.docStatus}>
                <AppText variant="tiny" style={[styles.statusText, { color: "#2e7d32" }]}>
                  {doc.verification_status}
                </AppText>
              </View>
            </View>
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
    padding: 16,
    marginBottom: 16,
  },
  uploadButton: {
    marginTop: 0,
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
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 13,
    color: "#666666",
    marginTop: 8,
  },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  docInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  docText: {
    flex: 1,
  },
  docName: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  docType: {
    fontSize: 11,
    color: "#666666",
    marginBottom: 0,
  },
  docStatus: {
    alignItems: "flex-end",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
});
