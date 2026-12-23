
import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";

type Props = {
  title: string;
  subtitle: string;
  icon: string;
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export default function InstitutionAdminPage({
  title,
  subtitle,
  icon,
  children,
  refreshing = false,
  onRefresh,
}: Props) {
  const colors = useAppColors();
  const { user } = useAuth();
  const institution = user?.institution?.name || "Your institution";
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Admin";

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        ) : undefined
      }
    >
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.accent }]}>
          <IconSymbol name={icon} size={27} color={colors.primary} />
        </View>
        <View style={styles.heroCopy}>
          <AppText style={[styles.eyebrow, { color: colors.textAccent }]}>
            {institution.toUpperCase()}
          </AppText>
          <AppText style={[styles.heading, { color: colors.text }]}>{title}</AppText>
          <AppText style={[styles.subtitle, { color: colors.textSecondary }]}>
            {subtitle}
          </AppText>
        </View>
      </View>

      <AppText style={[styles.greeting, { color: colors.textSecondary }]}>
        Hello, {firstName}
      </AppText>

      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    padding: 18,
    paddingBottom: 120,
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
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCopy: { flex: 1 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.1, marginBottom: 4 },
  heading: { fontSize: 23, lineHeight: 29, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 3 },
  greeting: { fontSize: 13, marginTop: 18, marginBottom: 2 },
});
