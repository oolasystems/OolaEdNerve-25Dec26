
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  View,
} from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import type { ThemeColors } from "@/constants/theme";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppDialogHost } from "@/components/ui/app-dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

type FieldType = "text" | "select" | "status";

type FieldConfig = {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: { label: string; value: string | number }[];
};

type ItemRender = {
  label: (item: Record<string, unknown>) => React.ReactNode;
  subtitle?: (item: Record<string, unknown>) => string | null;
  meta?: (item: Record<string, unknown>) => React.ReactNode;
};

type Config = {
  title: string;
  subtitle: string;
  icon: string;
  resourceKey: string;
  fields: FieldConfig[];
  emptyItem: () => Record<string, unknown>;
  list: () => Promise<unknown[]>;
  create: (input: Record<string, unknown>) => Promise<unknown>;
  update?: (id: number, input: Record<string, unknown>) => Promise<unknown>;
  remove?: (id: number) => Promise<unknown>;
  toggleStatus?: (id: number, status: string) => Promise<unknown>;
  statusField?: keyof Record<string, unknown>;
  itemRender: ItemRender;
  searchPlaceholder?: string;
};

export default function AcademicResourceScreen({ config }: { config: Config }) {
  const colors = useAppColors();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>(config.emptyItem());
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
      setForm(config.emptyItem());
      setEditingId(null);
      setError("");
      setOk("Created successfully.");
      setModalOpen(false);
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
      setForm(config.emptyItem());
      setEditingId(null);
      setError("");
      setOk("Updated successfully.");
      setModalOpen(false);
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

  const term = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
    if (!term) return list;
    return list.filter((item) => {
      const label = config.itemRender.label(item);
      const subtitle = config.itemRender.subtitle?.(item) ?? "";
      return String(label).toLowerCase().includes(term) ||
        String(subtitle).toLowerCase().includes(term);
    });
  }, [data, term, config.itemRender]);

  const handleFieldChange = (key: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCreate = () => {
    clearMessages();
    void createMutation.mutate(form);
  };

  const handleSave = () => {
    clearMessages();
    if (editingId === null) return;
    void updateMutation.mutate({ id: editingId, input: form });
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

  const getStatus = (item: Record<string, unknown>): string | undefined => {
    if (!config.statusField) return undefined;
    const value = item[config.statusField];
    return typeof value === "string" ? value : undefined;
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(config.emptyItem());
    setError("");
    setOk("");
    setModalOpen(true);
  };

  const openEdit = (item: Record<string, unknown>) => {
    setEditingId(item.id as number);
    setForm({ ...item });
    setError("");
    setOk("");
    setModalOpen(true);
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
    <>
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

        <View style={styles.searchBar}>
          <AppInput
            value={search}
            onChangeText={setSearch}
            placeholder={config.searchPlaceholder ?? "Search by name or code..."}
            style={[styles.searchInput, { color: colors.text, backgroundColor: colors.backgroundElement }]}
          />
        </View>

        <View style={styles.toolbar}>
          <AppButton
            title="+ Add"
            variant="primary"
            onPress={openCreate}
            style={[styles.addButton, { flex: 1 }]}
          />
        </View>

        <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
            {config.title} ({filtered.length})
          </AppText>
          {filtered.length === 0 ? (
            <View style={styles.emptyState}>
              <IconSymbol name={config.icon} size={32} color={colors.textMuted} />
              <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>
                {term ? "No records match your search." : "No records found."}
              </AppText>
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => {
                const status = getStatus(item);
                return (
                  <View
                    key={String(item.id)}
                    style={[styles.item, { borderColor: colors.border }]}
                  >
                    <View style={styles.content}>
                      {config.itemRender.label(item)}
                      {config.itemRender.subtitle ? (
                        <AppText variant="muted" style={[styles.meta, { color: colors.textMuted }]}>
                          {config.itemRender.subtitle(item)}
                        </AppText>
                      ) : null}
                      {status ? (
                        <AppText
                          variant="muted"
                          style={[
                            styles.meta,
                            { color: statusBadgeColor(status, colors), fontWeight: "600" },
                          ]}
                        >
                          {status}
                        </AppText>
                      ) : null}
                      {config.itemRender.meta ? config.itemRender.meta(item) : null}
                    </View>
                    <View style={styles.actions}>
                      {config.toggleStatus && status ? (
                        <AppButton
                          title={status === "active" ? "Deactivate" : "Activate"}
                          variant="small"
                          icon={status === "active" ? "user-x" : "user-check"}
                          onPress={() => handleToggle(item.id as number, status)}
                          loading={toggleMutation.isPending}
                          style={styles.actionButton}
                        />
                      ) : null}
                      {config.update ? (
                        <AppButton
                          title="Edit"
                          variant="small"
                          icon="pencil"
                          onPress={() => openEdit(item)}
                          style={styles.actionButton}
                        />
                      ) : null}
                      {config.remove ? (
                        <AppButton
                          title="Delete"
                          variant="small"
                          icon="trash-2"
                          onPress={() => handleDelete(item.id as number)}
                          loading={deleteMutation.isPending}
                          style={styles.actionButton}
                        />
                      ) : null}
                    </View>
                  </View>
                );
              }}
            />
          )}
        </View>
      </InstitutionAdminPage>

      <AppDialogHost
        visible={modalOpen}
        onClose={() => { setModalOpen(false); setEditingId(null); setForm(config.emptyItem()); clearMessages(); }}
        title={editingId ? "Edit Record" : "Add New"}
      >
        {config.fields.map((field) => (
          <View key={field.key} style={styles.formRow}>
            <AppText variant="label" style={[styles.fieldLabel, { color: colors.text }]}>
              {field.label}
            </AppText>
            {field.type === "select" && field.options ? (
              <AppInput
                value={String(form[field.key] ?? "")}
                onChangeText={(value) => handleFieldChange(field.key, value)}
                placeholder={field.placeholder ?? ""}
                style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
              />
            ) : (
              <AppInput
                value={String(form[field.key] ?? "")}
                onChangeText={(value) => handleFieldChange(field.key, value)}
                placeholder={field.placeholder ?? ""}
                style={[styles.input, { color: colors.text, backgroundColor: colors.backgroundElement }]}
              />
            )}
          </View>
        ))}
        {error ? (
          <AppText variant="error" style={[styles.formError, { color: colors.danger }]}>
            {error}
          </AppText>
        ) : null}
        <View style={styles.formActions}>
          <AppButton
            title="Cancel"
            variant="primary"
            onPress={() => { setModalOpen(false); setEditingId(null); setForm(config.emptyItem()); clearMessages(); }}
            style={[styles.blockButton, { flex: 1 }]}
          />
          <AppButton
            title={editingId ? "Update" : "Create"}
            variant="primary"
            loading={editingId ? updateMutation.isPending : createMutation.isPending}
            onPress={editingId ? handleSave : handleCreate}
            style={[styles.blockButton, { flex: 1 }]}
          />
        </View>
      </AppDialogHost>
    </>
  );
}

function statusBadgeColor(status: string, colors: ThemeColors) {
  switch (status) {
    case "active":
    case "published":
    case "approved":
      return colors.success;
    case "inactive":
    case "archived":
    case "dropped":
    case "completed":
      return colors.textMuted;
    case "upcoming":
    case "submitted":
      return colors.textAccent ?? colors.primary;
    default:
      return colors.textMuted;
  }
}

const styles = StyleSheet.create({
  loading: { paddingTop: 60, alignItems: "center" },
  empty: { paddingTop: 60, alignItems: "center" },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  searchBar: { marginBottom: 12 },
  searchInput: { fontSize: 14, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  toolbar: { marginBottom: 12 },
  addButton: { minHeight: 44 },
  listCard: { borderWidth: 1, borderRadius: 12, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 17, fontWeight: "800", marginBottom: 12 },
  formRow: { marginBottom: 10 },
  fieldLabel: { fontSize: 13, fontWeight: "600", marginBottom: 4 },
  input: { fontSize: 14, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  blockButton: { marginTop: 8 },
  retryButton: { marginTop: 12 },
  list: { gap: 8 },
  item: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12, borderBottomWidth: 1, borderRadius: 8 },
  content: { flex: 1 },
  name: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  meta: { fontSize: 11, marginBottom: 2 },
  actions: { gap: 6 },
  editButton: { minHeight: 36, paddingHorizontal: 12, flex: 1 },
  actionButton: { minHeight: 32, paddingHorizontal: 8 },
  emptyState: { alignItems: "center", paddingVertical: 24 },
  emptyText: { marginTop: 12 },
  formError: { marginTop: 8, marginBottom: 8 },
  formActions: { flexDirection: "row", gap: 10, marginTop: 12 },
});
