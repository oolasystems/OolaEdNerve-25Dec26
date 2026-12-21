import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { AppButton } from "@/components/ui/app-button";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { getActiveRoleCode, getRoleLabel } from "@/lib/rbac";
import { ROLES } from "@/constants/CONSTANTS";

export default function WorkspaceHome() {
  const { user, logout } = useAuth();
  const colors = useAppColors();
  const role = getActiveRoleCode(user);
  const institution = user?.institution?.name ?? "Your institution";

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      return;
    }
  };

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.hero,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.heroIcon, { backgroundColor: colors.accent }]}>
          <IconSymbol
            name="building-2"
            size={27}
            color={colors.primary}
          />
        </View>
        <View style={styles.heroCopy}>
          <AppText
            style={[styles.eyebrow, { color: colors.textAccent }]}
          >
            {institution.toUpperCase()}
          </AppText>
          <AppText style={[styles.title, { color: colors.text }]}>
            Institution workspace
          </AppText>
          <AppText
            style={[styles.subtitle, { color: colors.textSecondary }]}
          >
            {getRoleLabel(user)} · {user?.email ?? ""}
          </AppText>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <AppText style={[styles.sectionTitle, { color: colors.text }]}>
          Workspace status
        </AppText>
        <AppText
          style={[styles.body, { color: colors.textSecondary }]}
        >
          Your account is active and authenticated. Institution module
          screens are enabled as their API and UI phases are completed.
        </AppText>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <AppText style={[styles.sectionTitle, { color: colors.text }]}>
          Session
        </AppText>
        <AppText
          style={[styles.body, { color: colors.textSecondary }]}
        >
          Role: {role ?? "Unknown"}
        </AppText>
        <AppText
          style={[styles.body, { color: colors.textSecondary }]}
        >
          Institution ID: {user?.institution_id ?? "Not available"}
        </AppText>
        <AppButton
          title="Sign out"
          onPress={handleLogout}
          style={styles.button}
        />
      </View>

      {role !== ROLES.STUDENT && (
        <AppText
          style={[styles.footer, { color: colors.textSecondary }]}
        >
          Contact your institution administrator if a workspace is
          missing from your access.
        </AppText>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    padding: 18,
    paddingBottom: 110,
    maxWidth: 900,
    width: "100%",
    alignSelf: "center",
  },
  hero: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 18,
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCopy: { flex: 1 },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  title: { fontSize: 23, lineHeight: 29, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 3 },
  card: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: "800", marginBottom: 8 },
  body: { fontSize: 14, lineHeight: 21 },
  button: { marginTop: 16, alignSelf: "flex-start" },
  footer: { fontSize: 12, lineHeight: 18, marginTop: 12 },
});