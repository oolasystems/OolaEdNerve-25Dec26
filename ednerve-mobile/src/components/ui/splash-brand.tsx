import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/contexts/theme-context";
import { useAppColors } from "@/hooks/use-app-colors";

export function SplashBrand() {
  const { theme, accentColor } = useTheme();
  const colors = useAppColors();
  const isDark = theme === "dark";

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.glow, { backgroundColor: accentColor }]} />
      <View style={styles.brand}>
        <Image
          source={isDark
            ? require("@/assets/brand-mark.png")
            : require("@/assets/brand-mark-light.png")}
          style={styles.mark}
          resizeMode="contain"
          accessibilityLabel="OolaEdNerve"
        />
        <Text style={[styles.name, { color: colors.text }]}>
          <Text style={{ color: colors.text }}>Oola</Text>
          <Text style={{ color: accentColor }}>EdNerve</Text>
        </Text>
        <Text style={[styles.tagline, { color: colors.textMuted }]}>
          HIGHER EDUCATION ERP PLATFORM
        </Text>
      </View>
      <View style={styles.loading}>
        <ActivityIndicator size="small" color={accentColor} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>Preparing your workspace…</Text>
      </View>
      <Text style={[styles.footer, { color: colors.textMuted }]}>© {new Date().getFullYear()} Oola Systems</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  glow: { position: "absolute", width: 230, height: 230, borderRadius: 120, opacity: 0.055, top: "25%" },
  brand: { alignItems: "center", justifyContent: "center" },
  mark: { width: 86, height: 100, marginBottom: 14 },
  name: { fontSize: 30, lineHeight: 36, fontWeight: "800", letterSpacing: -1.1 },
  tagline: { fontSize: 9, fontWeight: "700", letterSpacing: 1.7, marginTop: 7 },
  loading: { position: "absolute", bottom: 76, alignItems: "center", gap: 10 },
  loadingText: { fontSize: 12, letterSpacing: 0.2 },
  footer: { position: "absolute", bottom: 28, fontSize: 10 },
});
