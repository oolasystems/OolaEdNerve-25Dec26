
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import {
  useMentoringAssignments,
  useMentoringOptions,
  useAssignMentor,
  useMentoringInterventions,
  useSaveMentoringIntervention,
} from "@/modules/institution/hooks/use-institution";

export default function InstitutionMentoringScreen() {
  const colors = useAppColors();
  const assignmentsQuery = useMentoringAssignments();
  const optionsQuery = useMentoringOptions();
  const interventionsQuery = useMentoringInterventions();
  const assignMentor = useAssignMentor();
  const saveIntervention = useSaveMentoringIntervention();

  const [mentorId, setMentorId] = useState<number | null>(null);
  const [studentId, setStudentId] = useState<number | null>(null);
  const [interventionTitle, setInterventionTitle] = useState("");
  const [interventionDesc, setInterventionDesc] = useState("");
  const [interventionStudentId, setInterventionStudentId] = useState<number | null>(null);
  const [formError, setFormError] = useState("");

  const assignments = Array.isArray(assignmentsQuery.data) ? assignmentsQuery.data : [];
  const options = optionsQuery.data;
  const interventions = Array.isArray(interventionsQuery.data) ? interventionsQuery.data : [];

  const mentorOptions = (options?.mentors ?? []).map((m) => ({ value: m.id, label: m.name }));
  const studentOptions = (options?.students ?? []).map((s) => ({ value: s.id, label: s.name }));

  const handleAssign = async () => {
    setFormError("");
    if (mentorId === null || studentId === null) {
      setFormError("Select both a mentor and a student.");
      return;
    }
    try {
      await assignMentor.mutateAsync({ mentor_id: mentorId, student_id: studentId });
      setMentorId(null);
      setStudentId(null);
      assignmentsQuery.refetch();
    } catch {
      setFormError("Unable to assign mentor.");
    }
  };

  const handleSaveIntervention = async () => {
    setFormError("");
    if (interventionStudentId === null || !interventionTitle.trim()) {
      setFormError("Student and title are required.");
      return;
    }
    try {
      await saveIntervention.mutateAsync({
        student_id: interventionStudentId,
        title: interventionTitle.trim(),
        description: interventionDesc.trim() || null,
      });
      setInterventionTitle("");
      setInterventionDesc("");
      setInterventionStudentId(null);
      interventionsQuery.refetch();
    } catch {
      setFormError("Unable to save intervention.");
    }
  };

  return (
    <InstitutionAdminPage title="Student Mentoring" subtitle="Mentor assignments and interventions" icon="handshake">
      {formError ? (
        <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <AppText variant="body" style={{ color: colors.danger }}>{formError}</AppText>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>Assign Mentor</AppText>
        <View style={styles.row}>
          <AppButton
            title={mentorId === null ? "Select mentor" : mentorOptions.find((o) => o.value === mentorId)?.label ?? "Select mentor"}
            variant="small"
            onPress={() => {
              if (mentorOptions.length === 0) return;
              // simple cycle through options
              const idx = mentorOptions.findIndex((o) => o.value === mentorId);
              const next = mentorOptions[(idx + 1) % mentorOptions.length];
              setMentorId(next.value);
            }}
            style={styles.pickerButton}
          />
          <AppButton
            title={studentId === null ? "Select student" : studentOptions.find((o) => o.value === studentId)?.label ?? "Select student"}
            variant="small"
            onPress={() => {
              if (studentOptions.length === 0) return;
              const idx = studentOptions.findIndex((o) => o.value === studentId);
              const next = studentOptions[(idx + 1) % studentOptions.length];
              setStudentId(next.value);
            }}
            style={styles.pickerButton}
          />
        </View>
        <AppButton
          title="Assign"
          variant="primary"
          loading={assignMentor.isPending}
          onPress={handleAssign}
          style={styles.blockButton}
        />
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>Mentor Assignments ({assignments.length})</AppText>
        {assignments.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="handshake" size={32} color={colors.textMuted} />
            <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>No mentoring assignments.</AppText>
          </View>
        ) : (
          <View style={styles.list}>
            {assignments.map((a) => (
              <View key={a.id} style={[styles.item, { borderColor: colors.border }]}>
                <AppText variant="bodyBold" style={[styles.name, { color: colors.text }]}>
                  {a.mentor?.name ?? "Mentor"} → {a.student?.name ?? "Student"}
                </AppText>
                {a.student?.registration_number ? (
                  <AppText variant="muted" style={[styles.meta, { color: colors.textMuted }]}>
                    {a.student.registration_number}
                  </AppText>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>Save Intervention</AppText>
        <View style={styles.row}>
          <AppButton
            title={interventionStudentId === null ? "Select student" : studentOptions.find((o) => o.value === interventionStudentId)?.label ?? "Select student"}
            variant="small"
            onPress={() => {
              if (studentOptions.length === 0) return;
              const idx = studentOptions.findIndex((o) => o.value === interventionStudentId);
              const next = studentOptions[(idx + 1) % studentOptions.length];
              setInterventionStudentId(next.value);
            }}
            style={styles.pickerButton}
          />
        </View>
        <AppInput
          value={interventionTitle}
          onChangeText={setInterventionTitle}
          placeholder="Intervention title"
          style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
        />
        <AppInput
          value={interventionDesc}
          onChangeText={setInterventionDesc}
          placeholder="Description (optional)"
          style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement, marginTop: 8 }]}
        />
        <AppButton
          title="Save Intervention"
          variant="primary"
          loading={saveIntervention.isPending}
          onPress={handleSaveIntervention}
          style={styles.blockButton}
        />
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>Interventions ({interventions.length})</AppText>
        {interventions.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="clipboard-list" size={32} color={colors.textMuted} />
            <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>No interventions recorded.</AppText>
          </View>
        ) : (
          <View style={styles.list}>
            {interventions.map((iv) => (
              <View key={iv.id} style={[styles.item, { borderColor: colors.border }]}>
                <AppText variant="bodyBold" style={[styles.name, { color: colors.text }]}>
                  {iv.title}
                </AppText>
                {iv.description ? (
                  <AppText variant="body" style={[styles.detail, { color: colors.textSecondary }]}>{iv.description}</AppText>
                ) : null}
                <AppText variant="muted" style={[styles.meta, { color: colors.textMuted }]}>{iv.status}</AppText>
              </View>
            ))}
          </View>
        )}
      </View>
    </InstitutionAdminPage>
  );
}

const styles = StyleSheet.create({
  loading: { paddingTop: 60, alignItems: "center" },
  empty: { paddingTop: 60, alignItems: "center" },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 17, fontWeight: "800", marginBottom: 12 },
  row: { flexDirection: "row", gap: 8, marginBottom: 12, flexWrap: "wrap" },
  pickerButton: { minHeight: 40, paddingHorizontal: 12, flex: 1 },
  blockButton: { marginTop: 8 },
  list: { gap: 8 },
  item: { padding: 12, borderBottomWidth: 1, borderRadius: 8 },
  name: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  meta: { fontSize: 11, marginBottom: 4 },
  detail: { fontSize: 12, lineHeight: 16, marginTop: 2 },
  input: { fontSize: 14, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  emptyState: { alignItems: "center", paddingVertical: 24 },
  emptyText: { marginTop: 12 },
});
