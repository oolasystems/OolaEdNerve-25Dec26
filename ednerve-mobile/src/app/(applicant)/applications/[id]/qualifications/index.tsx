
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
import type {
  AdmissionApplicationQualification,
  AdmissionSaveQualificationsInput,
} from "@/types/applicant";

export default function ApplicationQualificationsScreen() {
  const { token } = useApplicantAuth();
  const colors = useAppColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();

  const id = Number(params.id);

  const { data: form, isLoading, error } = useQuery({
    queryKey: queryKeys.applicant.qualifications(id),
    queryFn: () => applicantService.getForm(token!, id),
    enabled: Boolean(token) && Number.isFinite(id),
  });

  const qualifications = form?.qualifications ?? [];

  const [editingId, setEditingId] = React.useState<number | null>(null);
  const [qualData, setQualData] = React.useState<{
    qualification_level: string;
    qualification_name: string;
    board_or_university: string;
    institution_name: string;
    country: string;
    state: string;
    roll_number: string;
    passing_year: string;
    result_status: string;
    maximum_marks: string;
    marks_obtained: string;
    cgpa: string;
    percentage: string;
    stream_or_subjects: string;
    qualifying_route_id: string;
  }>({
    qualification_level: "",
    qualification_name: "",
    board_or_university: "",
    institution_name: "",
    country: "",
    state: "",
    roll_number: "",
    passing_year: "",
    result_status: "",
    maximum_marks: "",
    marks_obtained: "",
    cgpa: "",
    percentage: "",
    stream_or_subjects: "",
    qualifying_route_id: "",
  });

  const emptyQualData = {
    qualification_level: "",
    qualification_name: "",
    board_or_university: "",
    institution_name: "",
    country: "",
    state: "",
    roll_number: "",
    passing_year: "",
    result_status: "",
    maximum_marks: "",
    marks_obtained: "",
    cgpa: "",
    percentage: "",
    stream_or_subjects: "",
    qualifying_route_id: "",
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: AdmissionSaveQualificationsInput = {
        qualifications: [
          {
            id: editingId ?? undefined,
            qualification_level: qualData.qualification_level,
            qualification_name: qualData.qualification_name,
            board_or_university: qualData.board_or_university || undefined,
            institution_name: qualData.institution_name || undefined,
            country: qualData.country || undefined,
            state: qualData.state || undefined,
            roll_number: qualData.roll_number || undefined,
            passing_year: qualData.passing_year ? Number(qualData.passing_year) : undefined,
            result_status: qualData.result_status || undefined,
            maximum_marks: qualData.maximum_marks ? Number(qualData.maximum_marks) : undefined,
            marks_obtained: qualData.marks_obtained ? Number(qualData.marks_obtained) : undefined,
            cgpa: qualData.cgpa ? Number(qualData.cgpa) : undefined,
            percentage: qualData.percentage ? Number(qualData.percentage) : undefined,
            stream_or_subjects: qualData.stream_or_subjects || undefined,
            qualifying_route_id: qualData.qualifying_route_id ? Number(qualData.qualifying_route_id) : undefined,
          },
        ],
      };
      return applicantService.saveQualifications(token!, id, payload);
    },
    onSuccess: () => {
      setEditingId(null);
      setQualData(emptyQualData);
      queryClient.invalidateQueries({ queryKey: queryKeys.applicant.qualifications(id) });
    },
  });

  const isEditing = Boolean(editingId);

  const handleEdit = (q: AdmissionApplicationQualification) => {
    setEditingId(q.id);
    setQualData({
      qualification_level: q.qualification_level,
      qualification_name: q.qualification_name,
      board_or_university: q.board_or_university ?? "",
      institution_name: q.institution_name ?? "",
      country: q.country ?? "",
      state: q.state ?? "",
      roll_number: q.roll_number ?? "",
      passing_year: String(q.passing_year ?? ""),
      result_status: q.result_status ?? "",
      maximum_marks: String(q.maximum_marks ?? ""),
      marks_obtained: String(q.marks_obtained ?? ""),
      cgpa: String(q.cgpa ?? ""),
      percentage: String(q.percentage ?? ""),
      stream_or_subjects: q.stream_or_subjects ?? "",
      qualifying_route_id: String(q.qualifying_route_id ?? ""),
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setQualData(emptyQualData);
  };

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading qualifications…</AppText>
      </ScrollView>
    );
  }

  if (error) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="error">Qualifications not available.</AppText>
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
          {isEditing ? "Edit Qualification" : "Academic Qualifications"}
        </AppText>
        <Pressable style={styles.backPressable} onPress={() => (router as any).pop()}>
          <AppText variant="tiny" style={styles.backText}>Back</AppText>
        </Pressable>
      </View>

      <View style={styles.section}>
        <AppText variant="label" style={styles.sectionTitle}>
          Existing Qualifications
        </AppText>
        {qualifications.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="file-text" size={32} color={colors.textMuted} />
            <AppText variant="body" style={styles.emptyText}>
              No qualifications added yet.
            </AppText>
          </View>
        ) : (
          qualifications.map((q) => (
            <View key={q.id} style={styles.qualRow}>
              <View style={styles.qualInfo}>
                <AppText variant="body" style={styles.qualName}>
                  {q.qualification_name}
                </AppText>
                <AppText variant="tiny" style={styles.qualMeta}>
                  {q.qualification_level} · {q.board_or_university ?? "—"} · {q.passing_year ?? "—"}
                </AppText>
              </View>
              <View style={styles.qualActions}>
                <Pressable style={styles.editButton} onPress={() => handleEdit(q)}>
                  <AppText variant="tiny" style={styles.editText}>Edit</AppText>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <AppText variant="label" style={styles.formTitle}>
          {isEditing ? "Edit Qualification Details" : "Add Qualification"}
        </AppText>

        <AppInput
          value={qualData.qualification_level}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, qualification_level: v }))}
          placeholder="Qualification Level (e.g. High School, Bachelor's)"
        />
        <AppInput
          value={qualData.qualification_name}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, qualification_name: v }))}
          placeholder="Qualification Name"
        />
        <AppInput
          value={qualData.board_or_university}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, board_or_university: v }))}
          placeholder="Board or University"
        />
        <AppInput
          value={qualData.institution_name}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, institution_name: v }))}
          placeholder="Institution Name"
        />
        <AppInput
          value={qualData.country}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, country: v }))}
          placeholder="Country"
        />
        <AppInput
          value={qualData.state}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, state: v }))}
          placeholder="State"
        />
        <AppInput
          value={qualData.roll_number}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, roll_number: v }))}
          placeholder="Roll Number"
        />
        <AppInput
          value={qualData.passing_year}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, passing_year: v }))}
          placeholder="Passing Year"
          keyboardType="numeric"
        />
        <AppInput
          value={qualData.result_status}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, result_status: v }))}
          placeholder="Result Status"
        />
        <AppInput
          value={qualData.maximum_marks}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, maximum_marks: v }))}
          placeholder="Maximum Marks"
          keyboardType="numeric"
        />
        <AppInput
          value={qualData.marks_obtained}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, marks_obtained: v }))}
          placeholder="Marks Obtained"
          keyboardType="numeric"
        />
        <AppInput
          value={qualData.cgpa}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, cgpa: v }))}
          placeholder="CGPA"
          keyboardType="numeric"
        />
        <AppInput
          value={qualData.percentage}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, percentage: v }))}
          placeholder="Percentage"
          keyboardType="numeric"
        />
        <AppInput
          value={qualData.stream_or_subjects}
          onChangeText={(v) => setQualData((prev) => ({ ...prev, stream_or_subjects: v }))}
          placeholder="Stream or Subjects"
        />

        <AppText variant="label" style={styles.routeLabel}>Qualifying Route</AppText>
        <Pressable style={styles.selectContainer}>
          <AppText variant="body" style={styles.selectValue}>
            {qualData.qualifying_route_id || "Select a route"}
          </AppText>
          <IconSymbol name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>

        <AppButton
          title={isEditing ? "Update Qualification" : "Add Qualification"}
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
  qualRow: {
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
  qualInfo: {
    flex: 1,
  },
  qualName: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  qualMeta: {
    fontSize: 11,
    color: "#666666",
    marginBottom: 0,
  },
  qualActions: {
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
  routeLabel: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#333333",
    marginTop: 12,
    marginBottom: 6,
  },
  selectContainer: {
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
  selectValue: {
    fontSize: 13,
    color: "#1a1a1a",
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
