import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import dayjs from "dayjs";

import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAppColors } from "@/hooks/use-app-colors";

export function formatDate(value: string | number | null | undefined, format = "DD MMM YYYY"): string {
  if (!value) return "—";
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format(format) : "—";
}

export function formatDateTime(value: string | number | null | undefined): string {
  if (!value) return "—";
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format("DD MMM YYYY, h:mm A") : "—";
}

export function formatMoney(value: number | string | null | undefined): string {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function toneFor(status: string | null | undefined): "success" | "warning" | "danger" | "neutral" {
  const value = (status || "").toLowerCase();
  if (["approved", "completed", "current", "paid", "processed", "published", "success", "present", "late", "available", "active"].includes(value)) {
    return "success";
  }
  if (["pending", "submitted", "review", "pending_approval", "queued", "partial", "blocked", "held"].includes(value)) {
    return "warning";
  }
  if (["rejected", "failed", "cancelled", "waived", "error", "eligibility_blocked", "withheld"].includes(value)) {
    return "danger";
  }
  return "neutral";
}

export function StatusBadge({ status }: { status?: string | null }) {
  const colors = useAppColors();
  const tone = toneFor(status);
  const palette = {
    success: { bg: `${colors.success}1A`, border: `${colors.success}4D`, text: colors.success },
    warning: { bg: `${colors.warning}1A`, border: `${colors.warning}4D`, text: colors.warning },
    danger: { bg: `${colors.danger}1A`, border: `${colors.danger}4D`, text: colors.danger },
    neutral: { bg: colors.backgroundElement, border: colors.border, text: colors.textSecondary },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <AppText style={[styles.badgeText, { color: palette.text }]}>
        {(status || "—").replace(/_/g, " ")}
      </AppText>
    </View>
  );
}

export function ProgressBar({ value, max = 100, color }: { value: number; max?: number; color?: string }) {
  const colors = useAppColors();
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <View style={[styles.track, { backgroundColor: colors.backgroundElement }]}>
      <View
        style={[
          styles.fill,
          { width: `${percent}%`, backgroundColor: color ?? (percent >= 75 ? colors.success : percent >= 50 ? colors.warning : colors.danger) },
        ]}
      />
    </View>
  );
}

export function Section({
  title,
  children,
  action,
  style,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  style?: object;
}) {
  const colors = useAppColors();
  return (
    <View style={[{ marginTop: 18 }, style]}>
      <View style={styles.sectionHeader}>
        <AppText style={[styles.sectionTitle, { color: colors.text }]}>{title}</AppText>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  const colors = useAppColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
      {children}
    </View>
  );
}

export function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  const colors = useAppColors();
  return (
    <View style={styles.detailRow}>
      <AppText style={[styles.detailLabel, { color: colors.textSecondary }]}>{label}</AppText>
      <AppText style={[styles.detailValue, { color: colors.text }]}>{value}</AppText>
    </View>
  );
}

export function StudentLoading({ label = "Loading..." }: { label?: string }) {
  const colors = useAppColors();
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText style={[styles.centeredText, { color: colors.textSecondary }]}>{label}</AppText>
    </View>
  );
}

export function StudentError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const colors = useAppColors();
  return (
    <View style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.danger + "4D" }]}>
      <View style={[styles.errorIcon, { backgroundColor: `${colors.danger}1A` }]}>
        <IconSymbol name="alert-circle" size={24} color={colors.danger} />
      </View>
      <AppText style={[styles.errorTitle, { color: colors.text }]}>We couldn&apos;t load this</AppText>
      <AppText style={[styles.errorText, { color: colors.textSecondary }]}>{message}</AppText>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [styles.retry, { borderColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}
          accessibilityRole="button"
        >
          <AppText style={{ color: colors.primary, fontWeight: "700" }}>Try again</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function StudentEmpty({
  icon = "file-text",
  title,
  message,
}: {
  icon?: string;
  title: string;
  message: string;
}) {
  const colors = useAppColors();
  return (
    <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.accent }]}>
        <IconSymbol name={icon} size={26} color={colors.primary} />
      </View>
      <AppText style={[styles.emptyTitle, { color: colors.text }]}>{title}</AppText>
      <AppText style={[styles.emptyText, { color: colors.textSecondary }]}>{message}</AppText>
    </View>
  );
}

export function InfoBanner({
  title,
  children,
  tone = "info",
}: {
  title?: string;
  children: React.ReactNode;
  tone?: "info" | "success" | "warning" | "danger";
}) {
  const colors = useAppColors();
  const palette = {
    info: { bg: colors.accent, border: colors.primary, text: colors.text },
    success: { bg: `${colors.success}1A`, border: `${colors.success}4D`, text: colors.text },
    warning: { bg: `${colors.warning}1A`, border: `${colors.warning}4D`, text: colors.text },
    danger: { bg: `${colors.danger}1A`, border: `${colors.danger}4D`, text: colors.text },
  }[tone];

  return (
    <View style={[styles.infoBanner, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      {tone === "success" ? (
        <IconSymbol name="check" size={18} color={colors.success} />
      ) : tone === "warning" || tone === "danger" ? (
        <IconSymbol name={tone === "danger" ? "alert-circle" : "shield-check"} size={18} color={palette.text} />
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <AppText style={{ color: palette.text, fontWeight: "700", fontSize: 13 }}>{title}</AppText> : null}
        <AppText style={{ color: palette.text, fontSize: 12, lineHeight: 18 }}>{children}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.3, textTransform: "uppercase" },
  track: { height: 8, borderRadius: 999, overflow: "hidden" },
  fill: { height: 8, borderRadius: 999 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: "800", flex: 1 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 7 },
  detailLabel: { fontSize: 13, flex: 1 },
  detailValue: { fontSize: 13, fontWeight: "600", flex: 1, textAlign: "right" },
  centered: { alignItems: "center", justifyContent: "center", paddingVertical: 64, gap: 12 },
  centeredText: { fontSize: 13 },
  errorCard: { borderWidth: 1, borderRadius: 16, padding: 18, alignItems: "center", gap: 8, marginTop: 18 },
  errorIcon: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  errorTitle: { fontSize: 16, fontWeight: "800" },
  errorText: { fontSize: 13, lineHeight: 19, textAlign: "center" },
  retry: { marginTop: 8, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 9, borderWidth: 1 },
  emptyCard: { borderWidth: 1, borderRadius: 16, padding: 24, alignItems: "center", gap: 8, marginTop: 18 },
  emptyIcon: { width: 54, height: 54, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  emptyTitle: { fontSize: 16, fontWeight: "800", textAlign: "center" },
  emptyText: { fontSize: 13, lineHeight: 19, textAlign: "center" },
  infoBanner: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 12 },
});