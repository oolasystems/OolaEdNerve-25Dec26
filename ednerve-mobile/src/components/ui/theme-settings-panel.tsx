import React, { useState } from "react";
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


  const panelWidth = Math.min(340, Math.max(280, width - 24));

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close appearance settings" />
        <View style={[styles.panel, { width: panelWidth, backgroundColor: colors.card, borderColor: colors.border }]}>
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
  overlay: { flex: 1, backgroundColor: "rgba(2,12,20,0.28)", alignItems: "flex-end", justifyContent: "flex-start", paddingTop: 72, paddingRight: 12 },
  backdrop: { ...StyleSheet.absoluteFillObject },
  panel: { maxHeight: "86%", borderRadius: 10, borderWidth: 1, overflow: "hidden", elevation: 18, shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 18 },
  header: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, gap: 12 },
  headerIcon: { width: 40, height: 40, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "800" },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  closeButton: { width: 30, height: 30, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 20 },
  section: { marginBottom: 22 },
  sectionLabel: { fontSize: 12, fontWeight: "800", letterSpacing: 0.5, marginBottom: 11 },
  modeOptions: { flexDirection: "row", gap: 8 },
  modeOption: { flex: 1, minHeight: 70, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 9 },
  modeLabel: { fontSize: 12, fontWeight: "600" },
  paletteGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  swatch: { width: "31.5%", minHeight: 58, borderWidth: 1, borderRadius: 8, padding: 8, flexDirection: "row", alignItems: "center", gap: 7 },
  swatchDot: { width: 23, height: 23, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  swatchLabel: { flex: 1, fontSize: 10, fontWeight: "600" },
  customRow: { minHeight: 48, borderWidth: 1, borderRadius: 8, flexDirection: "row", alignItems: "center", paddingHorizontal: 10, gap: 10 },
  customSwatch: { width: 27, height: 27, borderRadius: 4, borderWidth: 1, borderColor: "rgba(120,140,150,0.4)" },
  customInput: { flex: 1, paddingVertical: 9, fontSize: 13, fontWeight: "600" },
  applyButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  hexHint: { fontSize: 10, marginTop: 5 },
  note: { fontSize: 11, lineHeight: 16, marginTop: 2 },
});
