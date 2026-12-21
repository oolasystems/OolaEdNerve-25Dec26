import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/contexts/theme-context";

type Props = { width?: number; compact?: boolean };

export function BrandLogo({ width = 250, compact = false }: Props) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const markSize = compact ? 30 : Math.min(58, Math.max(46, width * 0.22));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="OolaEdNerve Higher Education ERP Platform"
      style={[styles.container, compact && styles.compactContainer, { maxWidth: width }]}
    >
      <Image
        source={dark
          ? require("@/assets/brand-mark.png")
          : require("@/assets/brand-mark-light.png")}
        style={{ width: markSize, height: markSize * 1.16 }}
        resizeMode="contain"
      />
      <View style={styles.wordmark}>
        <Text numberOfLines={1} style={[styles.name, compact && styles.compactName]}>
          <Text style={{ color: dark ? "#FFFFFF" : "#081A2E" }}>Oola</Text>
          <Text style={{ color: dark ? "#8CB9FF" : "#2868C7" }}>EdNerve</Text>
        </Text>
        {!compact && (
          <Text numberOfLines={1} style={[styles.tagline, { color: dark ? "#A9BAC8" : "#526779" }]}>
            HIGHER EDUCATION ERP PLATFORM
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 10,
    width: "100%",
  },
  compactContainer: { alignSelf: "flex-start", justifyContent: "flex-start", gap: 7 },
  wordmark: { flexShrink: 1, justifyContent: "center" },
  name: { fontSize: 25, lineHeight: 30, fontWeight: "800", letterSpacing: -1.1 },
  compactName: { fontSize: 15, lineHeight: 19, letterSpacing: -0.45 },
  tagline: { fontSize: 8.5, lineHeight: 13, fontWeight: "600", letterSpacing: 1.1, marginTop: 2 },
});
