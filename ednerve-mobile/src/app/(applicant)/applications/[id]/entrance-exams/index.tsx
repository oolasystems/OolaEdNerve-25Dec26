
import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { applicantService } from "@/services/applicant-service";
import type { AdmissionSaveEntranceExamsInput } from "@/types/applicant";

export default function ApplicationEntranceExamsScreen() {
  const { token } = useApplicantAuth();
  const colors = useAppColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();

  const id = Number(params.id);

  const { data: form, isLoading, error } = useQuery({
    queryKey: queryKeys.applicant.entranceExams(id),
    queryFn: () => applicantService.getForm(token!, id),
    enabled: Boolean(token) && Number.isFinite(id),
  });

  const entranceExams = form?.entrance_exams ?? [];

  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [examData, setExamData] = React.useState<{
    exam_name: string;
    exam_year: string;
    registration_number: string;
    roll_number: string;
    paper_or_subject: string;
    score: string;
    maximum_score: string;
    score_percentage: string;
    percentile: string;
    rank: string;
    result_status: string;
  }>({
    exam_name: "",
    exam_year: "",
    registration_number: "",
    roll_number: "",
    paper_or_subject: "",
    score: "",
    maximum_score: "",
    score_percentage: "",
    percentile: "",
    rank: "",
    result_status: "",
  });

  const emptyExamData = {
    exam_name: "",
    exam_year: "",
    registration_number: "",
    roll_number: "",
    paper_or_subject: "",
    score: "",
    maximum_score: "",
    score_percentage: "",
    percentile: "",
    rank: "",
    result_status: "",
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: AdmissionSaveEntranceExamsInput = {
        entrance_exams: [
          {
            id: editingId ?? undefined,
            exam_name: examData.exam_name,
            exam_year: examData.exam_year || undefined,
            registration_number: examData.registration_number || undefined,
            roll_number: examData.roll_number || undefined,
            paper_or_subject: examData.paper_or_subject || undefined,
            score: examData.score ? Number(examData.score) : undefined,
            maximum_score: examData.maximum_score ? Number(examData.maximum_score) : undefined,
            score_percentage: examData.score_percentage ? Number(examData.score_percentage) : undefined,
            percentile: examData.percentile ? Number(examData.percentile) : undefined,
            rank: examData.rank ? Number(examData.rank) : undefined,
            result_status: examData.result_status || undefined,
            scorecard_document_id: undefined,
          },
        ],
      };
      return applicantService.saveEntranceExams(token!, id, payload);
    },
    onSuccess: () => {
      setEditingId(null);
      setExamData(emptyExamData);
      queryClient.invalidateQueries({ queryKey: queryKeys.applicant.entranceExams(id) });
    },
  });

  const isEditing = Boolean(editingId);

  const handleEdit = (e: { id: number; exam_name: string | null; exam_year: string | null; registration_number: string | null; roll_number: string | null; paper_or_subject: string | null; score: number | null; maximum_score: number | null; score_percentage: number | null; percentile: number | null; rank: number | null; result_status: string | null }) => {
    setEditingId(e.id);
    setExamData({
      exam_name: e.exam_name ?? "",
      exam_year: String(e.exam_year ?? ""),
      registration_number: e.registration_number ?? "",
      roll_number: e.roll_number ?? "",
      paper_or_subject: e.paper_or_subject ?? "",
      score: String(e.score ?? ""),
      maximum_score: String(e.maximum_score ?? ""),
      score_percentage: String(e.score_percentage ?? ""),
      percentile: String(e.percentile ?? ""),
      rank: String(e.rank ?? ""),
      result_status: e.result_status ?? "",
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setExamData(emptyExamData);
  };

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading entrance exams…</AppText>
      </ScrollView>
    );
  }

  if (error) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="error">Entrance exams not available.</AppText>
        <AppButton
          title="Back"
          onPress={() => (router.push as (path: string) => void)(`/apply/applications/${id}`)}
          style={styles.backButton}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          {isEditing ? "Edit Entrance Exam" : "Entrance Exams"}
        </AppText>
        <Pressable style={styles.backPressable} onPress={() => (router as any).pop()}>
          <AppText variant="tiny" style={styles.backText}>Back</AppText>
        </Pressable>
      </View>

      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          Existing Entrance Exams
        </AppText>
        {entranceExams.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="file-text" size={32} color={colors.textMuted} />
            <AppText variant="body" style={styles.emptyText}>
              No entrance exams added yet.
            </AppText>
          </View>
        ) : (
          entranceExams.map((e) => (
            <View key={e.id} style={styles.examRow}>
              <View style={styles.examInfo}>
                <AppText variant="body" style={styles.examName}>
                  {e.exam_name}
                </AppText>
                <AppText variant="tiny" style={styles.examMeta}>
                  {e.exam_year ?? "—"} · {e.roll_number ?? "—"} · {e.score ?? "—"}/{e.maximum_score ?? "—"}
                </AppText>
              </View>
              <View style={styles.examActions}>
                <Pressable style={styles.editButton} onPress={() => handleEdit(e)}>
                  <AppText variant="tiny" style={styles.editText}>Edit</AppText>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <AppText variant="label" style={styles.formTitle}>
          {isEditing ? "Edit Entrance Exam Details" : "Add Entrance Exam"}
        </AppText>

        <AppInput
          value={examData.exam_name}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, exam_name: v }))}
          placeholder="Exam Name (e.g. JEE Main, NEET, SAT)"
        />
        <AppInput
          value={examData.exam_year}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, exam_year: v }))}
          placeholder="Exam Year"
          keyboardType="numeric"
        />
        <AppInput
          value={examData.registration_number}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, registration_number: v }))}
          placeholder="Registration Number"
        />
        <AppInput
          value={examData.roll_number}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, roll_number: v }))}
          placeholder="Roll Number"
        />
        <AppInput
          value={examData.paper_or_subject}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, paper_or_subject: v }))}
          placeholder="Paper or Subject"
        />
        <AppInput
          value={examData.score}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, score: v }))}
          placeholder="Score"
          keyboardType="numeric"
        />
        <AppInput
          value={examData.maximum_score}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, maximum_score: v }))}
          placeholder="Maximum Score"
          keyboardType="numeric"
        />
        <AppInput
          value={examData.score_percentage}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, score_percentage: v }))}
          placeholder="Score Percentage"
          keyboardType="numeric"
        />
        <AppInput
          value={examData.percentile}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, percentile: v }))}
          placeholder="Percentile"
          keyboardType="numeric"
        />
        <AppInput
          value={examData.rank}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, rank: v }))}
          placeholder="Rank"
          keyboardType="numeric"
        />
        <AppInput
          value={examData.result_status}
          onChangeText={(v) => setExamData((prev) => ({ ...prev, result_status: v }))}
          placeholder="Result Status"
        />

        <AppButton
          title={isEditing ? "Update Entrance Exam" : "Add Entrance Exam"}
          loading={saveMutation.isPending}
          onPress={() => saveMutation.mutate()}
          style={styles.saveButton}
        />

        {isEditing && (
          <Pressable style={styles.cancelButton} onPress={handleCancel}>
            <AppText variant="body">Cancel</AppText>
          </Pressable>
        )}
      </View>

      <View style={styles.navRow}>
        <AppButton
          title="Back to Application"
          variant="small"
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
  section: {
    marginBottom: 16,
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
  examRow: {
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
  examInfo: {
    flex: 1,
  },
  examName: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  examMeta: {
    fontSize: 11,
    color: "#666666",
    marginBottom: 0,
  },
  examActions: {
    alignItems: "flex-end",
  },
  editButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "#e3f2fd",
    borderRadius: 4,
  },
  editText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#2196f3",
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 16,
  },
  saveButton: {
    marginTop: 16,
  },
  cancelButton: {
    marginTop: 8,
    alignItems: "center",
  },
  navRow: {
    marginTop: 16,
  },
  backButton: {
    marginTop: 16,
  },
});
