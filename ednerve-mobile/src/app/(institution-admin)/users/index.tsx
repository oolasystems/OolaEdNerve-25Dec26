
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { useInstitutionUsers, useCreateInstitutionUser, useUpdateInstitutionUser, useDeleteInstitutionUser } from "@/modules/institution/hooks/use-institution";

export default function InstitutionUsersScreen() {
  const colors = useAppColors();
  const {
    data: usersPage,
    isLoading,
    error,
    refetch,
  } = useInstitutionUsers({ page: 1, per_page: 20 });
  const createUser = useCreateInstitutionUser();
  const updateUser = useUpdateInstitutionUser();
  const deleteUser = useDeleteInstitutionUser();

  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    status: "active" as string,
  });
  const [formError, setFormError] = useState("");

  const users = usersPage?.data ?? [];

  const openCreate = () => {
    setEditingUserId(null);
    setForm({ name: "", email: "", phone: "", password: "", status: "active" });
    setFormError("");
  };

  const openEdit = (user: typeof users[0]) => {
    setEditingUserId(user.id);
    setForm({
      name: user.name ?? "",
      email: user.email ?? "",
      phone: user.phone ?? "",
      password: "",
      status: user.status ?? "active",
    });
    setFormError("");
  };

  const handleFieldChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Name is required.");
      return;
    }
    if (!form.email.trim()) {
      setFormError("Email is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (!editingUserId && form.password.trim().length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    try {
      if (editingUserId) {
        await updateUser.mutateAsync({
          id: editingUserId,
          input: {
            name: form.name.trim() || undefined,
            email: form.email.trim() || undefined,
            phone: form.phone.trim() || null,
            status: form.status || undefined,
          },
        });
      } else {
        await createUser.mutateAsync({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          password: form.password.trim(),
          role_id: 0,
        });
      }
      setEditingUserId(null);
      setFormError("");
      refetch();
    } catch {
      setFormError("Unable to save user. Please try again.");
    }
  };

  const handleDeactivate = async (id: number) => {
    try {
      await deleteUser.mutateAsync(id);
      refetch();
    } catch {
      setFormError("Unable to deactivate user. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <InstitutionAdminPage
        title="Institution Users"
        subtitle="Manage institution user accounts and roles"
        icon="users"
      >
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>
            Loading users...
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (error) {
    return (
      <InstitutionAdminPage
        title="Institution Users"
        subtitle="Manage institution user accounts and roles"
        icon="users"
      >
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>
            Unable to load users.
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  return (
    <InstitutionAdminPage
      title="Institution Users"
      subtitle="Manage institution user accounts and roles"
      icon="users"
    >
      {editingUserId ? (
        <View style={[styles.editCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
            {editingUserId ? "Edit User" : "Add User"}
          </AppText>
          {formError && (
            <AppText variant="error" style={[styles.formError, { color: colors.danger }]}>
              {formError}
            </AppText>
          )}
          <View style={styles.formRow}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Full Name
            </AppText>
            <AppInput
              value={form.name}
              onChangeText={(v) => handleFieldChange("name", v)}
              placeholder="Aisha Khan"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomWidth: 0 }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Email
            </AppText>
            <AppInput
              value={form.email}
              onChangeText={(v) => handleFieldChange("email", v)}
              placeholder="name@institution.edu.in"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomColor: colors.border }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Phone
            </AppText>
            <AppInput
              value={form.phone}
              onChangeText={(v) => handleFieldChange("phone", v)}
              placeholder="+91 00000 00000"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomColor: colors.border }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Password
            </AppText>
            <AppInput
              value={form.password}
              onChangeText={(v) => handleFieldChange("password", v)}
              placeholder="••••••••"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={[styles.formRow, { borderBottomWidth: 0 }]}>
            <AppText variant="label" style={[styles.labelText, { color: colors.textMuted }]}>
              Status
            </AppText>
            <AppInput
              value={form.status}
              onChangeText={(v) => handleFieldChange("status", v)}
              placeholder="active"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.backgroundElement },
              ]}
            />
          </View>
          <View style={styles.formActions}>
            <AppButton
              title="Cancel"
              variant="primary"
              onPress={() => setEditingUserId(null)}
              style={styles.cancelButton}
            />
            <AppButton
              title="Save user"
              variant="primary"
              loading={createUser.isPending || updateUser.isPending}
              onPress={handleSave}
              style={styles.saveButton}
            />
          </View>
        </View>
      ) : (
        <>
          <View style={styles.toolbar}>
            <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
              Institution Users
            </AppText>
            <AppButton
              title="Add User"
              icon="plus"
              variant="primary"
              onPress={openCreate}
              style={styles.addButton}
            />
          </View>
          {users.length === 0 ? (
            <View style={styles.emptyState}>
              <IconSymbol name="users" size={32} color={colors.textMuted} />
              <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>
                No users found for this institution.
              </AppText>
            </View>
          ) : (
            <View style={styles.usersList}>
              {users.map((user) => (
                <View
                  key={user.id}
                  style={[styles.userItem, { borderColor: colors.border, backgroundColor: colors.surface }]}
                >
                  <View style={styles.userContent}>
                    <View style={styles.userNameRow}>
                      <AppText variant="bodyBold" style={[styles.userName, { color: colors.text }]}>
                        {user.name ?? "Unknown User"}
                      </AppText>
                      <AppText variant="muted" style={[styles.userBadge, { color: colors.textMuted }]}>
                        {user.status === "active" ? "Active" : "Inactive"}
                      </AppText>
                    </View>
                    <AppText variant="body" style={[styles.userEmail, { color: colors.textSecondary }]}>
                      {user.email ?? "—"}
                    </AppText>
                    <AppText variant="muted" style={[styles.userRole, { color: colors.textMuted }]}>
                      Role: {user.role?.name ?? "—"}
                    </AppText>
                  </View>
                  <View style={styles.userActions}>
                    <AppButton
                      title="Edit"
                      variant="small"
                      icon="pencil"
                      onPress={() => openEdit(user)}
                      style={styles.editUserButton}
                    />
                    {user.status !== "inactive" && (
                      <AppButton
                        title="Deactivate"
                        variant="small"
                        icon="trash-2"
                        onPress={() => handleDeactivate(user.id)}
                        style={styles.deactivateButton}
                        loading={deleteUser.isPending}
                      />
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
      )}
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
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  addButton: {
    minHeight: 36,
    paddingHorizontal: 12,
  },
  usersList: {
    gap: 8,
  },
  userItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  userContent: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  userName: {
    fontSize: 14,
    fontWeight: "700",
  },
  userBadge: {
    fontSize: 10,
    fontWeight: "700",
  },
  userEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  userRole: {
    fontSize: 12,
    marginTop: 2,
  },
  userActions: {
    gap: 8,
  },
  editUserButton: {
    minHeight: 32,
    paddingHorizontal: 10,
  },
  deactivateButton: {
    minHeight: 32,
    paddingHorizontal: 10,
  },
  editCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  formRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#D8E3E8",
  },
  input: {
    flex: 1,
    fontSize: 14,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  labelText: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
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
  formError: {
    marginBottom: 8,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
  },
});
