
import React, { useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import {
  useInstitutionRoleAssignments,
  useCreateRoleAssignment,
  useDeleteRoleAssignment,
  useInstitutionUsers,
  useInstitutionRoles,
} from "@/modules/institution/hooks/use-institution";

type AssignmentFormState = {
  user_id: number | null;
  role_id: number | null;
  academic_unit_id: string;
};

function OptionPicker({
  visible,
  title,
  options,
  selectedValue,
  onSelect,
  onClose,
  colors,
}: {
  visible: boolean;
  title: string;
  options: { value: number; label: string }[];
  selectedValue: number | null;
  onSelect: (value: number) => void;
  onClose: () => void;
  colors: ReturnType<typeof useAppColors>;
}) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.modalBackdrop, { backgroundColor: "rgba(0,0,0,0.45)" }]}>
        <View
          style={[
            styles.modalSheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <AppText variant="label" style={[styles.modalTitle, { color: colors.text }]}>
            {title}
          </AppText>
          <ScrollView style={styles.modalList}>
            {options.map((option) => {
              const selected = selectedValue === option.value;
              return (
                <View
                  key={option.value}
                  style={[
                    styles.modalOption,
                    { borderColor: colors.border },
                    selected && {
                      backgroundColor: colors.accent,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <AppText
                    variant="body"
                    style={[
                      styles.modalOptionLabel,
                      { color: selected ? colors.primary : colors.text },
                    ]}
                  >
                    {option.label}
                  </AppText>
                  {selected ? (
                    <IconSymbol name="check" size={16} color={colors.primary} />
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
          <AppButton
            title="Cancel"
            variant="primary"
            onPress={onClose}
            style={styles.modalButton}
          />
        </View>
      </View>
    </Modal>
  );
}

export default function InstitutionAssignmentsScreen() {
  const colors = useAppColors();
  const {
    data: assignments,
    isLoading,
    error,
    refetch,
  } = useInstitutionRoleAssignments();
  const { data: usersPage } = useInstitutionUsers({ page: 1, per_page: 100 });
  const { data: roles } = useInstitutionRoles();
  const createAssignment = useCreateRoleAssignment();
  const deleteAssignment = useDeleteRoleAssignment();

  const [form, setForm] = useState<AssignmentFormState>({
    user_id: null,
    role_id: null,
    academic_unit_id: "",
  });
  const [formError, setFormError] = useState("");
  const [picker, setPicker] = useState<"user" | "role" | null>(null);

  const users = usersPage?.data ?? [];
  const assignmentList = assignments ?? [];
  const userOptions = users.map((u) => ({
    value: u.id,
    label: `${u.name} (${u.email})`,
  }));
  const roleOptions = (roles ?? []).map((r) => ({
    value: r.id,
    label: `${r.name} (${r.code})`,
  }));

  const handleSave = async () => {
    setFormError("");
    if (form.user_id === null) {
      setFormError("Please select a user.");
      return;
    }
    if (form.role_id === null) {
      setFormError("Please select a role.");
      return;
    }
    try {
      await createAssignment.mutateAsync({
        user_id: form.user_id,
        role_id: form.role_id,
        academic_unit_id: form.academic_unit_id
          ? Number(form.academic_unit_id)
          : null,
      });
      setForm({ user_id: null, role_id: null, academic_unit_id: "" });
      refetch();
    } catch {
      setFormError("Unable to create the assignment. Please try again.");
    }
  };

  const handleRevoke = (id: number) => {
    Alert.alert("Revoke Role", "Are you sure you want to revoke this role assignment?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Revoke",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAssignment.mutateAsync(id);
            refetch();
          } catch {
            setFormError("Unable to revoke the assignment. Please try again.");
          }
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <InstitutionAdminPage
        title="Role Assignments"
        subtitle="Assign and revoke institution-level roles"
        icon="clipboard-list"
      >
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>
            Loading role assignments...
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (error) {
    return (
      <InstitutionAdminPage
        title="Role Assignments"
        subtitle="Assign and revoke institution-level roles"
        icon="clipboard-list"
      >
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>
            Unable to load role assignments.
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  return (
    <InstitutionAdminPage
      title="Role Assignments"
      subtitle="Assign and revoke institution-level roles"
      icon="clipboard-list"
    >
      {formError ? (
        <View style={[styles.formErrorBanner, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <AppText variant="body" style={{ color: colors.danger }}>
            {formError}
          </AppText>
        </View>
      ) : null}

      <View style={[styles.createCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
            Assign a Role
          </AppText>
          <AppText variant="muted" style={{ color: colors.textMuted }}>
            {createAssignment.isPending ? "Saving..." : "New assignment"}
          </AppText>
        </View>

        <View style={styles.formRow}>
          <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
            User
          </AppText>
          <View style={styles.pickerButton}>
            <AppButton
              title={form.user_id === null ? "Select user" : userOptions.find((o) => o.value === form.user_id)?.label ?? "Select user"}
              variant="small"
              onPress={() => setPicker("user")}
              style={styles.pickerInner}
            />
          </View>
        </View>

        <View style={[styles.formRow, { borderBottomColor: colors.border }]}>
          <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
            Role
          </AppText>
          <View style={styles.pickerButton}>
            <AppButton
              title={form.role_id === null ? "Select role" : roleOptions.find((o) => o.value === form.role_id)?.label ?? "Select role"}
              variant="small"
              onPress={() => setPicker("role")}
              style={styles.pickerInner}
            />
          </View>
        </View>

        <View style={[styles.formRow, { borderBottomWidth: 0 }]}>
          <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
            Academic Unit (optional)
          </AppText>
          <AppInput
            value={form.academic_unit_id}
            onChangeText={(v) => setForm((prev) => ({ ...prev, academic_unit_id: v }))}
            placeholder="Leave blank for institution-wide"
            keyboardType="number-pad"
            style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
          />
        </View>

        <View style={styles.formActions}>
          <AppButton
            title="Clear"
            variant="primary"
            onPress={() => {
              setForm({ user_id: null, role_id: null, academic_unit_id: "" });
              setFormError("");
            }}
            style={styles.cancelButton}
          />
          <AppButton
            title="Create Assignment"
            variant="primary"
            loading={createAssignment.isPending}
            onPress={handleSave}
            style={styles.saveButton}
          />
        </View>
      </View>

      <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          Active Role Assignments
        </AppText>
        {assignmentList.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="clipboard-list" size={32} color={colors.textMuted} />
            <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>
              No role assignments found.
            </AppText>
          </View>
        ) : (
          <View style={styles.assignmentsList}>
            {assignmentList.map((assignment) => (
              <View
                key={assignment.id}
                style={[
                  styles.assignmentItem,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                ]}
              >
                <View style={styles.assignmentContent}>
                  <AppText
                    variant="bodyBold"
                    style={[styles.assignmentUser, { color: colors.text }]}
                  >
                    {assignment.user?.name ?? "Unknown User"}
                  </AppText>
                  <AppText
                    variant="muted"
                    style={[styles.assignmentEmail, { color: colors.textMuted }]}
                  >
                    {assignment.user?.email ?? "—"}
                  </AppText>
                  <AppText
                    variant="body"
                    style={[styles.assignmentRole, { color: colors.textSecondary }]}
                  >
                    Role: {assignment.role?.name ?? "—"}
                    {assignment.role?.code && ` (${assignment.role.code})`}
                  </AppText>
                  {assignment.academic_unit_id ? (
                    <AppText
                      variant="muted"
                      style={[styles.assignmentUnit, { color: colors.textMuted }]}
                    >
                      Scope: Academic Unit {assignment.academic_unit_id}
                    </AppText>
                  ) : (
                    <AppText
                      variant="muted"
                      style={[styles.assignmentUnit, { color: colors.textMuted }]}
                    >
                      Scope: Institution-wide
                    </AppText>
                  )}
                </View>
                <AppButton
                  title="Revoke"
                  variant="small"
                  icon="trash-2"
                  onPress={() => handleRevoke(assignment.id)}
                  style={styles.revokeButton}
                  loading={deleteAssignment.isPending}
                />
              </View>
            ))}
          </View>
        )}
      </View>

      <OptionPicker
        visible={picker === "user"}
        title="Select a user"
        options={userOptions}
        selectedValue={form.user_id}
        onSelect={(value) => {
          setForm((prev) => ({ ...prev, user_id: value }));
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
        colors={colors}
      />
      <OptionPicker
        visible={picker === "role"}
        title="Select a role"
        options={roleOptions}
        selectedValue={form.role_id}
        onSelect={(value) => {
          setForm((prev) => ({ ...prev, role_id: value }));
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
        colors={colors}
      />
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
  createCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  listCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  formErrorBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 12,
  },
  formRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#D8E3E8",
  },
  labelText: {
    width: 140,
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  pickerButton: {
    flex: 1,
  },
  pickerInner: {
    minHeight: 44,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 14,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  assignmentsList: {
    gap: 8,
  },
  assignmentItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  assignmentContent: {
    flex: 1,
  },
  assignmentUser: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  assignmentEmail: {
    fontSize: 11,
    marginBottom: 4,
  },
  assignmentRole: {
    fontSize: 12,
    lineHeight: 16,
  },
  assignmentUnit: {
    fontSize: 11,
    marginTop: 2,
  },
  revokeButton: {
    minHeight: 32,
    paddingHorizontal: 10,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  modalSheet: {
    maxHeight: 400,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 12,
  },
  modalList: {
    maxHeight: 240,
    marginBottom: 12,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  modalOptionLabel: {
    fontSize: 14,
    flex: 1,
  },
  modalButton: {
    minHeight: 44,
  },
});
