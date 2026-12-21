import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";

type Props = { title: string; subtitle: string; icon: string; description: string; actions?: { label: string; route?: string; icon: string }[] };

export default function StudentServiceScreen({ title, subtitle, icon, description, actions = [] }: Props) {
  const colors = useAppColors();
  const router = useRouter();
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Student";
  const institution = user?.institution?.name || "Your institution";

  const quickLinks = useMemo(() => actions, [actions]);

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.heroIcon, { backgroundColor: colors.accent }]}>
          <IconSymbol name={icon} size={27} color={colors.primary} />
        </View>
        <View style={styles.heroCopy}>
          <AppText style={[styles.eyebrow, { color: colors.textAccent }]}>{institution.toUpperCase()}</AppText>
          <AppText style={[styles.heading, { color: colors.text }]}>{title}</AppText>
          <AppText style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</AppText>
        </View>
      </View>

      <View style={styles.intro}>
        <AppText style={[styles.sectionTitle, { color: colors.text }]}>Hello, {firstName}</AppText>
        <AppText style={[styles.description, { color: colors.textSecondary }]}>{description}</AppText>
      </View>

      <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.infoIcon, { backgroundColor: colors.backgroundElement }]}>
          <IconSymbol name="info" size={20} color={colors.primary} />
        </View>
        <View style={styles.infoCopy}>
          <AppText style={[styles.infoTitle, { color: colors.text }]}>Your {title.toLowerCase()}</AppText>
          <AppText style={[styles.infoText, { color: colors.textSecondary }]}>
            Information shown here is subject to your institution&apos;s published records and access permissions.
          </AppText>
        </View>
      </View>

      {quickLinks.length > 0 && (
        <>
          <AppText style={[styles.sectionTitle, { color: colors.text, marginTop: 24, marginBottom: 12 }]}>Related services</AppText>
          {quickLinks.map((item) => (
            <Pressable key={item.label} onPress={() => item.route && router.push(item.route as never)}
              style={({ pressed }) => [styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.82 : 1 }]}>
              <View style={[styles.actionIcon, { backgroundColor: colors.accent }]}>
                <IconSymbol name={item.icon} size={20} color={colors.primary} />
              </View>
              <AppText style={[styles.actionLabel, { color: colors.text }]}>{item.label}</AppText>
              <IconSymbol name="chevron-right" size={18} color={colors.textSecondary} />
            </Pressable>
          ))}
        </>
      )}

      <View style={[styles.footerNote, { borderColor: colors.border }]}>
        <IconSymbol name="shield-check" size={17} color={colors.textSecondary} />
        <AppText style={[styles.footerText, { color: colors.textSecondary }]}>Secure student access · Institution-authorised information</AppText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: 18, paddingBottom: 110, maxWidth: 900, width: "100%", alignSelf: "center" },
  hero: { borderWidth: 1, borderRadius: 18, padding: 18, flexDirection: "row", alignItems: "center", gap: 14 },
  heroIcon: { width: 58, height: 58, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  heroCopy: { flex: 1 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.1, marginBottom: 4 },
  heading: { fontSize: 23, lineHeight: 29, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 3 },
  intro: { marginTop: 25, marginBottom: 16 },
  sectionTitle: { fontSize: 19, fontWeight: "800" },
  description: { fontSize: 14, lineHeight: 21, marginTop: 6 },
  infoCard: { borderWidth: 1, borderRadius: 15, padding: 16, flexDirection: "row", gap: 12 },
  infoIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  infoCopy: { flex: 1 },
  infoTitle: { fontSize: 15, fontWeight: "700", marginBottom: 5 },
  infoText: { fontSize: 13, lineHeight: 19 },
  actionCard: { minHeight: 64, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, marginBottom: 10, flexDirection: "row", alignItems: "center", gap: 12 },
  actionIcon: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  actionLabel: { flex: 1, fontSize: 14, fontWeight: "700" },
  footerNote: { marginTop: 25, borderTopWidth: 1, paddingTop: 15, flexDirection: "row", alignItems: "center", gap: 8 },
  footerText: { fontSize: 11, flex: 1 },
});
