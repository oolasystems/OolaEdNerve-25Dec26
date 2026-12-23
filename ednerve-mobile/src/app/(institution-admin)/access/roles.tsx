
import React from "react";
import { StyleSheet, View } from "react-native";

import InstitutionAdminPage from "@/modules/institution/components/institution-admin-page";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { useInstitutionRoles } from "@/modules/institution/hooks/use-institution";
import { IconSymbol } from "@/components/ui/icon-symbol";

export default function InstitutionRolesScreen() {
  const colors = useAppColors();
  const {
    data: roles,
    isLoading,
    error,
  } = useInstitutionRoles();

  if (isLoading) {
    return (
      <InstitutionAdminPage
        title="Role Catalogue"
        subtitle="Review institution roles available for assignment"
        icon="key-round"
      >
        <View style={[styles.loading, { backgroundColor: colors.background }]}>
          <AppText variant="muted" style={{ color: colors.textSecondary }}>
            Loading roles...
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  if (error) {
    return (
      <InstitutionAdminPage
        title="Role Catalogue"
        subtitle="Review institution roles available for assignment"
        icon="key-round"
      >
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <AppText variant="error" style={{ color: colors.danger }}>
            Unable to load roles.
          </AppText>
        </View>
      </InstitutionAdminPage>
    );
  }

  const roleList = roles ?? [];

  return (
    <InstitutionAdminPage
      title="Role Catalogue"
      subtitle="Review institution roles available for assignment"
      icon="key-round"
    >
      <View style={[styles.rolesCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="label" style={[styles.sectionTitle, { color: colors.text }]}>
          Available Roles
        </AppText>
        {roleList.length === 0 ? (
          <View style={styles.emptyState}>
            <IconSymbol name="key-round" size={32} color={colors.textMuted} />
            <AppText variant="body" style={[styles.emptyText, { color: colors.textSecondary }]}>
              No roles found.
            </AppText>
          </View>
        ) : (
          <View style={styles.rolesList}>
            {roleList.map((role) => (
              <View
                key={role.id}
                style={[
                  styles.roleItem,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                ]}
              >
                <View style={styles.roleContent}>
                  <AppText
                    variant="bodyBold"
                    style={[styles.roleName, { color: colors.text }]}
                  >
                    {role.name}
                  </AppText>
                  <AppText
                    variant="muted"
                    style={[styles.roleCode, { color: colors.textMuted }]}
                  >
                    {role.code}
                  </AppText>
                  {role.description && (
                    <AppText
                      variant="body"
                      style={[styles.roleDesc, { color: colors.textSecondary }]}
                    >
                      {role.description}
                    </AppText>
                  )}
                </View>
                <IconSymbol name="chevron-right" size={16} color={colors.textMuted} />
              </View>
            ))}
          </View>
        )}
      </View>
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
  rolesCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 12,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
  },
  rolesList: {
    gap: 8,
  },
  roleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  roleContent: {
    flex: 1,
  },
  roleName: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  roleCode: {
    fontSize: 11,
    marginBottom: 4,
  },
  roleDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
});
