import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";

const services = [
  { title: "Academics", detail: "Programme, subjects and timetable", icon: "graduation-cap", route: "/academics" },
  { title: "Attendance", detail: "Attendance summary and records", icon: "clipboard-check", route: "/attendance" },
  { title: "Examinations", detail: "Schedules, hall tickets and results", icon: "clipboard-list", route: "/examinations" },
  { title: "Fees & Payments", detail: "Fee dues, payments and receipts", icon: "wallet", route: "/finance" },
  { title: "Documents", detail: "Certificates and student documents", icon: "file-badge", route: "/documents" },
  { title: "My Profile", detail: "Personal and student information", icon: "user-round", route: "/profile" },
];

export default function Dashboard() {
  const colors = useAppColors();
  const router = useRouter();
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Student";
  const institution = user?.institution?.name || "Your institution";

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.welcome, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.welcomeMark, { backgroundColor: colors.accent }]}>
          <IconSymbol name="graduation-cap" size={27} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={[styles.eyebrow, { color: colors.textAccent }]}>{institution.toUpperCase()}</AppText>
          <AppText style={[styles.title, { color: colors.text }]}>Welcome, {firstName}</AppText>
          <AppText style={[styles.subtitle, { color: colors.textSecondary }]}>Your student workspace at a glance.</AppText>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <AppText style={[styles.sectionTitle, { color: colors.text }]}>Student services</AppText>
        <AppText style={[styles.sectionHint, { color: colors.textSecondary }]}>Quick access</AppText>
      </View>

      <View style={styles.grid}>
        {services.map((service) => (
          <Pressable key={service.title} onPress={() => router.push(service.route as never)}
            style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.82 : 1 }]}>
            <View style={[styles.iconBox, { backgroundColor: colors.accent }]}>
              <IconSymbol name={service.icon} size={23} color={colors.primary} />
            </View>
            <AppText style={[styles.cardTitle, { color: colors.text }]}>{service.title}</AppText>
            <AppText style={[styles.cardDetail, { color: colors.textSecondary }]}>{service.detail}</AppText>
            <View style={styles.cardBottom}>
              <AppText style={[styles.openLabel, { color: colors.textAccent }]}>Open service</AppText>
              <IconSymbol name="arrow-up-right" size={16} color={colors.primary} />
            </View>
          </Pressable>
        ))}
      </View>
      <View style={[styles.secure, { borderColor: colors.border }]}>
        <IconSymbol name="shield-check" size={17} color={colors.textSecondary} />
        <AppText style={[styles.secureText, { color: colors.textSecondary }]}>Your student information is protected by institution-level access controls.</AppText>
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: 16, paddingBottom: 110, maxWidth: 900, width: "100%", alignSelf: "center" },
  welcome: { borderWidth: 1, borderRadius: 18, padding: 18, flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 25 },
  welcomeMark: { width: 58, height: 58, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 23, fontWeight: "800" },
  subtitle: { fontSize: 13, marginTop: 4 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 13 },
  sectionTitle: { fontSize: 19, fontWeight: "800" },
  sectionHint: { fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: { width: "48%", flexGrow: 1, flexBasis: 145, minHeight: 174, borderWidth: 1, borderRadius: 15, padding: 14 },
  iconBox: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: "800", marginBottom: 5 },
  cardDetail: { fontSize: 12, lineHeight: 17, flex: 1 },
  cardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 13 },
  openLabel: { fontSize: 11, fontWeight: "700" },
  secure: { borderTopWidth: 1, marginTop: 24, paddingTop: 15, flexDirection: "row", alignItems: "center", gap: 8 },
  secureText: { fontSize: 11, flex: 1 },
});
