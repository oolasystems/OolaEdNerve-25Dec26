
import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type AcademicResource } from "@/modules/academic/services/academic-service";

type Config = {
  title: string;
  subtitle: string;
  icon: string;
  resourceKey: string;
  list: () => Promise<AcademicResource[]>;
  create: (input: Record<string, unknown>) => Promise<unknown>;
  update?: (id: number, input: Record<string, unknown>) => Promise<unknown>;
  remove?: (id: number) => Promise<unknown>;
  toggleStatus?: (id: number, status: string) => Promise<unknown>;
  statusField?: keyof AcademicResource;
};

export default function AcademicResourceScreen({ config }: { config: Config }) {
  const colors = useAppColors();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const clearMessages = () => { setError(""); setOk(""); };

  const { data, isLoading, error: queryError, refetch } = useQuery({
    queryKey: ["academic", config.resourceKey],
    queryFn: config.list,
  });

  const createMutation = useMutation({
    mutationFn: (input: Record<string, unknown>) => config.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["academic", config.resourceKey] });
      setName("");
      setCode("");
      setEditingId(null);
      setError("");
      setOk("Created successfully.");
    },
    onError: (err) => {
      setError(String(err?.message ?? "Unable to create. Please try again."));
      setOk("");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: Record<string, unknown> }) => {
      if (!config.update) throw new Error("Update not supported.");
      return config.update(id, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["academic", config.resourceKey] });
      setEditingId(null);
      setName("");
      setCode("");
      setError("");
      setOk("Updated successfully.");
    },
    onError: (err) => {
      setError(String(err?.message ?? "Unable to update. Please try again."));
      setOk("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => {
      if (!config.remove) throw new Error("Delete not supported.");
      return config.remove(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["academic", config.resourceKey] });
      setError("");
      setOk("Deleted successfully.");
    },
    onError: (err) => {
      setError(String(err?.message ?? "Unable to delete. Please try again."));
      setOk("");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => {
      if (!config.toggleStatus) throw new Error("Toggle not supported.");
      return config.toggleStatus(id, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["academic", config.resourceKey] });
      setError("");
      setOk("Status updated.");
    },
    onError: (err) => {
      setError(String(err?.message ?? "Unable to update status. Please try again."));
      setOk("");
    },
  });

  const list = Array.isArray(data) ? data : [];

  const handleCreate = () => {
    clearMessages();
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    void createMutation.mutate({ name: name.trim(), code: code.trim() || undefined });
  };

  const handleSave = () => {
    clearMessages();
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    if (editingId === null) return;
    void updateMutation.mutate({
      id: editingId,
      input: { name: name.trim(), code: code.trim() || undefined },
    });
  };

  const handleDelete = (id: number) => {
    Alert.alert(
      "Delete record",
      "Are you sure you want to delete this record? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            clearMessages();
            void deleteMutation.mutate(id);
          },
        },
      ],
    );
  };

  const handleToggle = (id: number, current: string | undefined) => {
    const next = current === "active" ? "inactive" : "active";
    clearMessages();
    void toggleMutation.mutate({ id, status: next });
  };

  const isEditing = (id: number) => editingId === id;

  const getStatus = (item: AcademicResource): string | undefined => {
    if (!config.statusField) return undefined;
    const value = item[config.statusField];
    return typeof value === "string" ? value : undefined;
  };

  if (isLoading) {
    return (
      <InstitutionAdminPage title={config.title} subtitle={config.subtitle} icon={config.icon}>
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>Loading...</AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (queryError) {
    return (
      <InstitutionAdminPage title={config.title} subtitle={config.subtitle} icon={config.icon}>
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>
            Unable to load data. Please try again.
          </AppText>
          <AppButton
            title="Retry"
            variant="primary"
            onPress={() => { clearMessages(); void refetch(); }}
            style={styles.retryButton}
          />
        </View>
      </InstitutionAdminPage>
    );
  }

  return (
    <InstitutionAdminPage title={config.title} subtitle={config.subtitle} icon={config.icon}>
      {error ? (
        <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <AppText variant="body" style={{ color: colors.danger }}>{error}</AppText>
        </View>
      ) : null}

      {ok ? (
        <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.success }]}>
          <AppText variant="body" style={{ color: colors.success }}>{ok}</AppText>
        </View>
      ) : null}

      <View style={[styles.createCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          {editingId ? "Edit Record" : "Add New"}
        </AppText>
        <View style={styles.formRow}>
          <AppInput
            value={code}
            onChangeText={setCode}
            placeholder="Code (optional)"
            style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
          />
        </View>
        <View style={styles.formRow}>
          <AppInput
            value={name}
            onChangeText={setName}
            placeholder="Name"
            style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
          />
        </View>
        <View style={styles.formActions}>
          <AppButton
            title={editingId ? "Update" : "Create"}
            variant="primary"
            loading={editingId ? updateMutation.isPending : createMutation.isPending}
            onPress={editingId ? handleSave : handleCreate}
            style={[styles.blockButton, { flex: 1 }]}
          />
          {editingId && (
            <AppButton
              title="Cancel"
              variant="primary"
              onPress={() => { setEditingId(null); setName(""); setCode(""); clearMessages(); }}
              style={[styles.blockButton, { flex: 1 }]}
            />
          )}
        </View>
      </View>

      <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          {config.title} ({list.length})
        </AppText>
        {list.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name={config.icon} size={32} color={colors.textMuted} />
            <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>No records found.</AppText>
          </View>
        ) : (
          <View style={styles.list}>
            {list.map((item) => {
              const status = getStatus(item);
              const editing = isEditing(item.id);
              return (
                <View
                  key={item.id}
                  style={[styles.item, { borderColor: colors.border }]}
                >
                  {editing ? (
                    <View style={[styles.editForm, { backgroundColor: colors.backgroundElement }]}>
                      <AppInput
                        value={code}
                        onChangeText={setCode}
                        placeholder="Code (optional)"
                        style={[styles.input, { color: colors.text }]}
                      />
                      <AppInput
                        value={name}
                        onChangeText={setName}
                        placeholder="Name"
                        style={[styles.input, { color: colors.text }]}
                      />
                    </View>
                  ) : (
                    <View style={styles.content}>
                      <AppText variant="bodyBold" style={[styles.name, { color: colors.text }]}>
                        {item.name ?? item.title ?? `#${item.id}`}
                      </AppText>
                      {item.code ? (
                        <AppText variant="muted" style={[styles.meta, { color: colors.textMuted }]}>{String(item.code)}</AppText>
                      ) : null}
                      {status ? (
                        <AppText variant="muted" style={[styles.meta, { color: colors.textMuted, fontWeight: "600" }]}>{status}</AppText>
                      ) : null}
                    </View>
                  )}
                  <View style={styles.actions}>
                    {editing ? (
                      <>
                        <AppButton
                          title="Update"
                          variant="primary"
                          icon="check"
                          onPress={handleSave}
                          loading={updateMutation.isPending}
                          style={styles.editButton}
                        />
                        <AppButton
                          title="Cancel"
                          variant="small"
                          onPress={() => { setEditingId(null); setName(""); setCode(""); clearMessages(); }}
                          style={styles.editButton}
                        />
                      </>
                    ) : (
                      <>
                        {config.toggleStatus && status ? (
                          <AppButton
                            title={status === "active" ? "Deactivate" : "Activate"}
                            variant="small"
                            icon={status === "active" ? "user-x" : "user-check"}
                            onPress={() => handleToggle(item.id, status)}
                            loading={toggleMutation.isPending}
                            style={styles.actionButton}
                          />
                        ) : null}
                        {config.update ? (
                          <AppButton
                            title="Edit"
                            variant="small"
                            icon="pencil"
                            onPress={() => {
                              setEditingId(item.id);
                              setName(item.name ?? "");
                              setCode(item.code ?? "");
                              clearMessages();
                            }}
                            style={styles.actionButton}
                          />
                        ) : null}
                        {config.remove ? (
                          <AppButton
                            title="Delete"
                            variant="small"
                            icon="trash-2"
                            onPress={() => handleDelete(item.id)}
                            loading={deleteMutation.isPending}
                            style={styles.actionButton}
                          />
                        ) : null}
                      </>
                    )}
                  </View>
                </View>
              );
            })}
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
  createCard: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 16 },
  listCard: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 17, fontWeight: "800", marginBottom: 12 },
  formRow: { marginBottom: 8 },
  input: { fontSize: 14, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  blockButton: { marginTop: 8 },
  retryButton: { marginTop: 12 },
  formActions: { flexDirection: "row", gap: 10, marginTop: 12 },
  list: { gap: 8 },
  item: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12, borderBottomWidth: 1, borderRadius: 8 },
  editForm: { flexDirection: "column", gap: 8 },
  content: { flex: 1 },
  name: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  meta: { fontSize: 11, marginBottom: 2 },
  actions: { gap: 6 },
  editButton: { minHeight: 36, paddingHorizontal: 12, flex: 1 },
  actionButton: { minHeight: 32, paddingHorizontal: 8 },
  emptyState: { alignItems: "center", paddingVertical: 24 },
  emptyText: { marginTop: 12 },
});
