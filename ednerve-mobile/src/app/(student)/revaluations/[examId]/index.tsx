
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi, type Revaluation, type RevaluationRequestInput } from "@/modules/students/services/student-service";

export default function RevaluationScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ examId?: string }>();

  const examId = Number(params.examId);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");

  const { data: revaluations, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.student.revaluations,
    queryFn: studentApi.getRevaluations,
  });

  const mutation = useMutation({
    mutationFn: (input: RevaluationRequestInput) => studentApi.createRevaluation(input),
    onSuccess: () => {
      setReason("");
      setSelectedSubjectId(null);
      setFormError("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.revaluations });
      void refetch();
    },
  });

  const myRequests = revaluations ?? [];
  const examRequests = myRequests.filter((r: Revaluation) => r.examination_id === examId);

  const submit = () => {
    if (!selectedSubjectId) {
      setFormError("Select a subject to request revaluation for.");
      return;
    }
    if (reason.trim().length < 10) {
      setFormError("Provide at least 10 characters explaining why you are requesting revaluation.");
      return;
    }
    setFormError("");
    mutation.mutate({ examination_id: examId, subject_id: selectedSubjectId, reason: reason.trim() });
  };

  const content = (() => {
    if (isLoading) {
      return <AppText style={{ color: colors.textSecondary, fontSize: 13 }}>Loading revaluation requests...</AppText>;
    }
    if (error) {
      return (
        <AppText style={{ color: colors.danger, fontSize: 13 }}>
          {getApiErrorMessage(error, "Unable to load revaluation requests.")}
        </AppText>
      );
    }

    return (
      <>
        <AppText style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 16 }}>
          Request revaluation for a subject you were graded on in an examination. Requests are reviewed by the
          examination office.
        </AppText>

        <View style={styles.card}>
          <AppText style={styles.cardTitle}>Request revaluation</AppText>

          <AppText style={styles.label}>Examination</AppText>
          <AppText style={styles.value}>Examination #{examId}</AppText>

          <AppText style={styles.label}>Subject</AppText>
          <View style={styles.subjectList}>
            {examRequests.length === 0 ? (
              <AppText style={styles.emptyText}>No subjects available for this examination.</AppText>
            ) : (
              examRequests.map((r: Revaluation) => (
                <Pressable
                  key={r.subject_id}
                  style={({ pressed }) => [
                    styles.subjectRow,
                    selectedSubjectId === r.subject_id && styles.subjectRowActive,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => setSelectedSubjectId(r.subject_id)}
                >
                  <AppText style={styles.subjectName}>
                    {r.subject_code ?? "—"} · {r.subject_name}
                  </AppText>
                  <AppText style={styles.subjectStatus}>{r.status}</AppText>
                </Pressable>
              ))
            )}
          </View>

          <AppText style={styles.label}>Reason</AppText>
          <AppInput
            multiline
            numberOfLines={3}
            value={reason}
            onChangeText={setReason}
            placeholder="Explain why you are requesting revaluation (at least 10 characters)"
            style={styles.textarea}
          />

          {formError ? <AppText style={styles.formError}>{formError}</AppText> : null}
          {mutation.isError ? (
            <AppText style={styles.formError}>
              {getApiErrorMessage(mutation.error, "Unable to submit the revaluation request.")}
            </AppText>
          ) : null}

          <AppButton
            title={mutation.isPending ? "Submitting..." : "Submit request"}
            loading={mutation.isPending}
            onPress={submit}
            style={styles.submitButton}
          />
        </View>

        {examRequests.length > 0 ? (
          <View style={styles.card}>
            <AppText style={styles.cardTitle}>Your requests for this examination</AppText>
            {examRequests.map((r: Revaluation) => (
              <View key={r.id} style={styles.historyRow}>
                <AppText style={styles.historySubject}>
                  {r.subject_code ?? "—"} · {r.subject_name}
                </AppText>
                <AppText style={styles.historyStatus}>{r.status}</AppText>
              </View>
            ))}
          </View>
        ) : null}
      </>
    );
  })();

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          Revaluation
        </AppText>
        <Pressable style={styles.backPressable} onPress={() => (router as any).pop()}>
          <AppText variant="tiny" style={styles.backText}>Back</AppText>
        </Pressable>
      </View>

      {content}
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
  },
  backPressable: {
    padding: 8,
  },
  backText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666666",
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#666666",
    marginBottom: 4,
  },
  value: {
    fontSize: 13,
    color: "#1a1a1a",
    marginBottom: 12,
  },
  subjectList: {
    gap: 8,
    marginBottom: 12,
  },
  subjectRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  subjectRowActive: {
    backgroundColor: "#eef7ff",
    borderColor: "#2196f3",
  },
  subjectName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  subjectStatus: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    color: "#666666",
  },
  textarea: {
    minHeight: 72,
    textAlignVertical: "top",
    marginBottom: 10,
  },
  submitButton: {
    marginTop: 8,
  },
  formError: {
    fontSize: 12,
    color: "#e53935",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 13,
    color: "#666666",
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  historySubject: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  historyStatus: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    color: "#666666",
  },
});
