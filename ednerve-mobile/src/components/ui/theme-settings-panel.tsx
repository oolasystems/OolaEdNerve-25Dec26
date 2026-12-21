import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { useTheme, ACCENT_PALETTES } from "@/contexts/theme-context";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAppColors } from "@/hooks/use-app-colors";

const MODES = [
  { value: "light" as const, label: "Light", icon: "sunny-outline" },
  { value: "dark" as const, label: "Dark", icon: "moon-outline" },
  { value: "system" as const, label: "System", icon: "monitor" },
];

type Props = { visible: boolean; onClose: () => void };

export const ThemeSettingsPanel: React.FC<Props> = ({ visible, onClose }) => {
  const { mode, setMode, accentPalette, setAccentPalette, accentColor, setCustomAccent } = useTheme();
  const colors = useAppColors();
  const { width } = useWindowDimensions();
  const [customValue, setCustomValue] = useState(accentColor);

  useEffect(() => {
    if (visible) setCustomValue(accentColor);
  }, [visible, accentColor]);

  const panelWidth = Math.min(560, width - 28);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close appearance settings" />
        <View style={[styles.panel, { width: panelWidth, backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={[styles.headerIcon, { backgroundColor: colors.accent }]}>
              <IconSymbol name="palette" size={19} color={colors.primary} />
            </View>
            <View style={styles.headerText}>
              <AppText style={[styles.headerTitle, { color: colors.text }]}>Appearance</AppText>
              <AppText style={[styles.headerSubtitle, { color: colors.textMuted }]}>Personalise your workspace</AppText>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close panel" style={styles.closeButton}>
              <AppText style={{ color: colors.textMuted, fontSize: 22 }}>×</AppText>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <View style={styles.section}>
              <AppText style={[styles.sectionLabel, { color: colors.textMuted }]}>THEME MODE</AppText>
              <View style={styles.modeOptions}>
                {MODES.map((item) => {
                  const selected = mode === item.value;
                  return (
                    <Pressable key={item.value} onPress={() => void setMode(item.value)}
                      accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={item.label}
                      style={[styles.modeOption, { backgroundColor: colors.backgroundElement, borderColor: selected ? colors.primary : colors.border }]}>
                      <IconSymbol name={item.icon} size={17} color={selected ? colors.primary : colors.textMuted} />
                      <AppText style={[styles.modeLabel, { color: selected ? colors.primary : colors.textMuted }]}>{item.label}</AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <AppText style={[styles.sectionLabel, { color: colors.textMuted }]}>ACCENT COLOUR</AppText>
              <View style={styles.paletteGrid}>
                {ACCENT_PALETTES.map((palette) => {
                  const selected = accentPalette === palette.id;
                  return (
                    <Pressable key={palette.id} onPress={() => void setAccentPalette(palette.id)}
                      accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${palette.label} accent`}
                      style={[styles.swatch, { backgroundColor: colors.backgroundElement, borderColor: selected ? colors.primary : colors.border }]}>
                      <View style={[styles.swatchDot, { backgroundColor: palette.color }]}>
                        {selected && <IconSymbol name="check" size={13} color="#FFFFFF" />}
                      </View>
                      <AppText style={[styles.swatchLabel, { color: colors.textMuted }]}>{palette.label}</AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <AppText style={[styles.sectionLabel, { color: colors.textMuted }]}>CUSTOM COLOUR</AppText>
              <View style={[styles.customRow, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
                <View style={[styles.customSwatch, { backgroundColor: accentColor }]} />
                <TextInput key={`${visible}-${accentColor}`} defaultValue={accentColor} onChangeText={setCustomValue} autoCapitalize="characters"
                  maxLength={7} placeholder="#0BC8B5" placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Custom accent hex colour"
                  style={[styles.customInput, { color: colors.text }]} />
                <Pressable onPress={() => void setCustomAccent(customValue.trim())}
                  accessibilityRole="button" accessibilityLabel="Apply custom accent"
                  style={[styles.applyButton, { backgroundColor: colors.primary }]}>
                  <AppText style={{ color: colors.primaryForeground, fontWeight: "700", fontSize: 12 }}>Apply</AppText>
                </Pressable>
              </View>
              <AppText style={[styles.hexHint, { color: colors.textMuted }]}>Enter a HEX colour, for example #0BC8B5.</AppText>
            </View>

            <AppText style={[styles.note, { color: colors.textMuted }]}>Your appearance preferences are saved on this device.</AppText>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(2,12,20,0.42)", alignItems: "center", justifyContent: "flex-start", paddingTop: 78, paddingHorizontal: 12, paddingBottom: 18 },
  backdrop: { ...StyleSheet.absoluteFill },
  panel: { maxHeight: "84%", borderRadius: 14, borderWidth: 1, overflow: "hidden", elevation: 20, shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.28, shadowRadius: 20 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingVertical: 17, borderBottomWidth: 1, gap: 13 },
  headerIcon: { width: 46, height: 46, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 19, fontWeight: "800" },
  headerSubtitle: { fontSize: 13, marginTop: 3 },
  closeButton: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 18, paddingTop: 20, paddingBottom: 22 },
  section: { marginBottom: 24 },
  sectionLabel: { fontSize: 13, fontWeight: "800", letterSpacing: 0.55, marginBottom: 13 },
  modeOptions: { flexDirection: "row", gap: 9 },
  modeOption: { flex: 1, minHeight: 86, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center", gap: 9, paddingVertical: 10 },
  modeLabel: { fontSize: 13, fontWeight: "700" },
  paletteGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 9 },
  swatch: { width: "31.8%", minHeight: 68, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9, flexDirection: "row", alignItems: "center", gap: 8 },
  swatchDot: { width: 25, height: 25, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  swatchLabel: { flex: 1, fontSize: 11, fontWeight: "700" },
  customRow: { minHeight: 56, borderWidth: 1, borderRadius: 9, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 11 },
  customSwatch: { width: 34, height: 34, borderRadius: 5, borderWidth: 1, borderColor: "rgba(120,140,150,0.4)" },
  customInput: { flex: 1, paddingVertical: 10, fontSize: 14, fontWeight: "700" },
  applyButton: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 7 },
  hexHint: { fontSize: 11, marginTop: 7 },
  note: { fontSize: 12, lineHeight: 18, marginTop: 3 },
});
