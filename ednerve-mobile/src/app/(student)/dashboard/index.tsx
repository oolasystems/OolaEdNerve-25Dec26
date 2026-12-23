import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import {
  ProgressBar,
  Section,
  StatusBadge,
  formatMoney,
} from "@/modules/students/components/student-ui";
import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { getActiveRoleCode } from "@/lib/rbac";
import { ROLES } from "@/constants/CONSTANTS";
import { studentApi } from "@/modules/students/services/student-service";
import WorkspaceHome from "@/components/workspace/home";

const services = [
  { title: "Academics", detail: "Programme, subjects and timetable", icon: "graduation-cap", route: "/academics" },
  { title: "Attendance", detail: "Attendance summary and records", icon: "clipboard-check", route: "/attendance" },
  { title: "Examinations", detail: "Schedules, hall tickets and results", icon: "clipboard-list", route: "/examinations" },
  { title: "Fees & Payments", detail: "Fee dues, payments and receipts", icon: "wallet", route: "/finance" },
  { title: "Documents", detail: "Certificates and document requests", icon: "file-badge", route: "/documents" },
  { title: "Service Requests", detail: "Certificates, transcripts and grievances", icon: "file-search", route: "/requests" },
  { title: "Notices", detail: "Timetable changes and announcements", icon: "calendar-days", route: "/notices" },
  { title: "Leave", detail: "Apply for and track leave", icon: "calendar", route: "/leave" },
  { title: "Notifications", detail: "Updates and announcements", icon: "bell", route: "/notifications" },
  { title: "My Profile", detail: "Personal and student information", icon: "user-round", route: "/profile" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const role = getActiveRoleCode(user);

  if (role && role !== ROLES.STUDENT) {
    return <WorkspaceHome />;
  }

  return <StudentDashboard />;
}

function StudentDashboard() {
  const colors = useAppColors();
  const router = useRouter();
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Student";
  const institution = user?.institution?.name || "Your institution";

  const { data: profile } = useQuery({
    queryKey: queryKeys.student.profile,
    queryFn: studentApi.getProfile,
  });
  const { data: attendance } = useQuery({
    queryKey: queryKeys.student.attendance,
    queryFn: studentApi.getAttendance,
  });
  const { data: finance } = useQuery({
    queryKey: queryKeys.student.finance,
    queryFn: studentApi.getFinance,
  });
  const { data: examinations } = useQuery({
    queryKey: queryKeys.student.examinations,
    queryFn: studentApi.getExaminations,
  });

  const attendancePercent = attendance?.overall.percentage;
  const examinationsCount = examinations?.length ?? 0;
  const programmeName = profile?.programme?.name || "Your programme";

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.welcome, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.welcomeMark, { backgroundColor: colors.accent }]}>
          <IconSymbol name="graduation-cap" size={27} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={[styles.eyebrow, { color: colors.textAccent }]}>{institution.toUpperCase()}</AppText>
          <AppText style={[styles.title, { color: colors.text }]}>Welcome, {firstName}</AppText>
          <AppText style={[styles.subtitle, { color: colors.textSecondary }]}>
            A live overview of your academic and financial position.
          </AppText>
        </View>
      </View>

      <Section title="Live overview">
        <View style={styles.overviewGrid}>
          <OverviewCard
            title="Attendance"
            value={attendancePercent !== undefined ? `${attendancePercent}%` : "—"}
            subtitle={
              attendance
                ? `${attendance.overall.present} of ${attendance.overall.total} classes present`
                : "Attendance summary unavailable"
            }
            icon="clipboard-check"
            onPress={() => router.push("/attendance")}
          >
            {attendance ? <ProgressBar value={attendancePercent ?? 0} /> : null}
          </OverviewCard>

          <OverviewCard
            title="Fees balance"
            value={finance ? formatMoney(finance.summary.balance) : "—"}
            subtitle={
              finance
                ? `${formatMoney(finance.summary.total_due)} due · ${formatMoney(finance.summary.total_paid)} paid`
                : "Fee summary unavailable"
            }
            icon="wallet"
            onPress={() => router.push("/finance")}
          />

          <OverviewCard
            title="Examinations"
            value={String(examinationsCount)}
            subtitle="Schedules, hall tickets and results"
            icon="clipboard-list"
            onPress={() => router.push("/examinations")}
          />

          <OverviewCard
            title="Enrolment"
            value={profile?.enrollment_status ?? "—"}
            subtitle={programmeName}
            icon="graduation-cap"
            onPress={() => router.push("/profile")}
          >
            <StatusBadge status={profile?.enrollment_status} />
          </OverviewCard>
        </View>
      </Section>

      <Section title="Student services" action={<AppText style={{ color: colors.textSecondary, fontSize: 12 }}>Quick access</AppText>}>
        <View style={styles.grid}>
          {services.map((service) => (
            <Pressable
              key={service.title}
              onPress={() => router.push(service.route as never)}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.82 : 1 },
              ]}
            >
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
      </Section>

      <View style={[styles.secure, { borderColor: colors.border }]}>
        <IconSymbol name="shield-check" size={17} color={colors.textSecondary} />
        <AppText style={[styles.secureText, { color: colors.textSecondary }]}>
          Your student information is protected by institution-level access controls.
        </AppText>
      </View>
    </ScrollView>
  );
}

function OverviewCard({
  title,
  value,
  subtitle,
  icon,
  onPress,
  children,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  onPress: () => void;
  children?: React.ReactNode;
}) {
  const colors = useAppColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.overviewCard,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
      ]}
      accessibilityRole="button"
    >
      <View style={[styles.overviewIcon, { backgroundColor: colors.accent }]}>
        <IconSymbol name={icon} size={21} color={colors.primary} />
      </View>
      <AppText style={[styles.overviewTitle, { color: colors.textSecondary }]}>{title}</AppText>
      <AppText style={[styles.overviewValue, { color: colors.text }]}>{value}</AppText>
      <AppText style={[styles.overviewSubtitle, { color: colors.textSecondary }]}>{subtitle}</AppText>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { padding: 16, paddingBottom: 110, maxWidth: 900, width: "100%", alignSelf: "center" },
  welcome: { borderWidth: 1, borderRadius: 18, padding: 18, flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 25 },
  welcomeMark: { width: 58, height: 58, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 23, fontWeight: "800" },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  overviewGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  overviewCard: { width: "48%", flexGrow: 1, flexBasis: 160, minHeight: 168, borderWidth: 1, borderRadius: 15, padding: 14 },
  overviewIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  overviewTitle: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  overviewValue: { fontSize: 19, fontWeight: "800", marginTop: 2 },
  overviewSubtitle: { fontSize: 11, lineHeight: 16, marginTop: 4, flex: 1 },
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