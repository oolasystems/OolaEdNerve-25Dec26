
import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import {
  useInstitutionStudents,
  useUpdateInstitutionStudentStatus,
} from "@/modules/institution/hooks/use-institution";

export default function InstitutionStudentsScreen() {
  const colors = useAppColors();
  const { data, isLoading, error, refetch } = useInstitutionStudents({ page: 1, per_page: 50 });
  const updateStatus = useUpdateInstitutionStudentStatus();

  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState("");

  const students = data?.data ?? [];

  const handleToggleStatus = (id: number, current: string) => {
    const next = current === "active" ? "inactive" : "active";
    Alert.alert(
      `${next === "active" ? "Activate" : "Deactivate"} Student`,
      `Set this student to ${next}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: next === "active" ? "Activate" : "Deactivate",
          style: next === "active" ? "default" : "destructive",
          onPress: async () => {
            try {
              await updateStatus.mutateAsync({ id, status: next });
              refetch();
            } catch {
              setFormError("Unable to update student status.");
            }
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <InstitutionAdminPage title="Students" subtitle="Student profiles and enrolment status" icon="graduation-cap">
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>Loading students...</AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (error) {
    return (
      <InstitutionAdminPage title="Students" subtitle="Student profiles and enrolment status" icon="graduation-cap">
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>Unable to load students.</AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  return (
    <InstitutionAdminPage title="Students" subtitle="Student profiles and enrolment status" icon="graduation-cap">
      {formError ? (
        <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <AppText variant="body" style={{ color: colors.danger }}>{formError}</AppText>
        </View>
      ) : null}

      <View style={[styles.searchCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name or registration number"
          style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
        />
      </View>

      <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          Students ({students.length})
        </AppText>
        {students.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="graduation-cap" size={32} color={colors.textMuted} />
            <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>
              No students found.
            </AppText>
          </View>
        ) : (
          <View style={styles.list}>
            {students
              .filter((s) => {
                if (!search.trim()) return true;
                const q = search.toLowerCase();
                const name = s.user?.name?.toLowerCase() ?? "";
                const reg = s.registration_number?.toLowerCase() ?? "";
                return name.includes(q) || reg.includes(q);
              })
              .map((student) => (
                <View
                  key={student.id}
                  style={[styles.item, { borderColor: colors.border, backgroundColor: colors.surface }]}
                >
                  <View style={styles.content}>
                    <AppText variant="bodyBold" style={[styles.name, { color: colors.text }]}>
                      {student.user?.name ?? "Unknown Student"}
                    </AppText>
                    <AppText variant="muted" style={[styles.meta, { color: colors.textMuted }]}>
                      {student.registration_number ?? "No registration number"}
                    </AppText>
                    <AppText variant="body" style={[styles.detail, { color: colors.textSecondary }]}>
                      {student.programme?.name ?? "No programme"}
                      {student.academic_section ? ` · ${student.academic_section.name}` : ""}
                    </AppText>
                    <AppText variant="muted" style={[styles.status, { color: student.enrollment_status === "active" ? colors.success : colors.warning }]}>
                      {student.enrollment_status}
                    </AppText>
                  </View>
                  <AppButton
                    title={student.enrollment_status === "active" ? "Deactivate" : "Activate"}
                    variant="small"
                    icon={student.enrollment_status === "active" ? "user-x" : "user-check"}
                    onPress={() => handleToggleStatus(student.id, student.enrollment_status)}
                    loading={updateStatus.isPending}
                    style={styles.actionButton}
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
  loading: { paddingTop: 60, alignItems: "center" },
  empty: { paddingTop: 60, alignItems: "center" },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  searchCard: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 16 },
  listCard: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 16 },
  input: { fontSize: 14, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  sectionTitle: { fontSize: 17, fontWeight: "800", marginBottom: 12 },
  list: { gap: 8 },
  item: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12, borderBottomWidth: 1, borderRadius: 8 },
  content: { flex: 1 },
  name: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  meta: { fontSize: 11, marginBottom: 4 },
  detail: { fontSize: 12, lineHeight: 16 },
  status: { fontSize: 11, marginTop: 2, fontWeight: "600" },
  actionButton: { minHeight: 32, paddingHorizontal: 10 },
  emptyState: { alignItems: "center", paddingVertical: 40 },
  emptyText: { marginTop: 12 },
});
