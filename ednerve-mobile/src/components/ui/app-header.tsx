import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { IconSymbol } from "./icon-symbol";
import { AppText } from "@/components/ui/app-text";
import { ThemeSettingsPanel } from "./theme-settings-panel";

type Props = { title: string; onMenuPress?: () => void };
type HeaderMenu = "help" | "profile" | null;

const AppHeader: React.FC<Props> = ({ title, onMenuPress }) => {
  const router = useRouter();
  const colors = useAppColors();
  const { logout, user } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [themePanelOpen, setThemePanelOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<HeaderMenu>(null);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setActiveMenu(null);
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      console.error("[Header] Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const displayName = user?.name?.trim() || "Account";

  return (
    <View style={styles.container}>
      <View style={styles.leftSection}>
        <Pressable onPress={onMenuPress} accessibilityRole="button"
          accessibilityLabel="Open navigation menu" hitSlop={8} style={styles.iconButton}>
          <IconSymbol name="menu" size={23} color="#EAF7FA" />
        </Pressable>
        <View style={styles.brand}>
          <AppText numberOfLines={1} style={styles.pageTitle}>{title}</AppText>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={() => setActiveMenu(activeMenu === "notifications" ? null : "notifications")}
          accessibilityRole="button" accessibilityLabel="Notifications" style={styles.iconButton}>
          <IconSymbol name="bell" size={19} color="#B9D0DA" />
        </Pressable>
        <Pressable onPress={() => setActiveMenu(activeMenu === "help" ? null : "help")}
          accessibilityRole="button" accessibilityLabel="Help and support" style={styles.iconButton}>
          <IconSymbol name="circle-help" size={20} color="#B9D0DA" />
        </Pressable>
        <Pressable onPress={() => { setActiveMenu(null); setThemePanelOpen(true); }}
          accessibilityRole="button" accessibilityLabel="Appearance settings" style={[styles.iconButton, styles.paletteButton]}>
          <IconSymbol name="palette" size={20} color="#EAF7FA" />
        </Pressable>
        <Pressable onPress={() => setActiveMenu(activeMenu === "profile" ? null : "profile")}
          accessibilityRole="button" accessibilityLabel="Open profile menu" style={styles.profileButton}>
          <IconSymbol name="user-round" size={21} color="#B9D0DA" />
          <IconSymbol name="chevron-down" size={14} color="#B9D0DA" />
        </Pressable>
        <Pressable onPress={handleLogout} disabled={isLoggingOut}
          accessibilityRole="button" accessibilityLabel="Log out" style={styles.logoutButton}>
          {isLoggingOut ? <ActivityIndicator size="small" color="#EAF7FA" /> :
            <IconSymbol name="log-out-outline" size={18} color="#EAF7FA" />}
        </Pressable>
      </View>

      {activeMenu !== null && (
        <Modal transparent visible animationType="fade" onRequestClose={() => setActiveMenu(null)}>
          <Pressable style={styles.menuBackdrop} onPress={() => setActiveMenu(null)}>
            <Pressable style={styles.dropdown} onPress={(event) => event.stopPropagation()}>
              {activeMenu === "help" ? (
                <>
                  <AppText style={styles.dropdownTitle}>Help & Support</AppText>
                  <AppText style={styles.dropdownText}>Help resources will be available here.</AppText>
                </>
              ) : activeMenu === "notifications" ? (
                <>
                  <AppText style={styles.dropdownTitle}>Notifications</AppText>
                  <AppText style={styles.dropdownText}>You are all caught up.</AppText>
                </>
              ) : (
                <>
                  <AppText style={styles.dropdownTitle}>{displayName}</AppText>
                  {!!user?.email && <AppText style={styles.dropdownText}>{user.email}</AppText>}
                  <View style={styles.dropdownDivider} />
                  <Pressable onPress={handleLogout} style={styles.dropdownAction}>
                    <IconSymbol name="log-out-outline" size={17} color={colors.danger ?? "#D85C67"} />
                    <AppText style={styles.dropdownActionText}>Sign out</AppText>
                  </Pressable>
                </>
              )}
            </Pressable>
          </Pressable>
        </Modal>
      )}

      <ThemeSettingsPanel visible={themePanelOpen} onClose={() => setThemePanelOpen(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minHeight: 64, width: "100%", flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", paddingHorizontal: 14,
    backgroundColor: "#0B3442", borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#176071", zIndex: 20, elevation: 5,
  },
  leftSection: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
  brand: { flexDirection: "row", alignItems: "center", gap: 7, flexShrink: 1 },
  brandIcon: { width: 31, height: 31 },
  pageTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", letterSpacing: 0.2 },
  brandTextWrap: { flexShrink: 1 },
  brandName: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", letterSpacing: -0.3 },
  brandTagline: { color: "#B8D1D8", fontSize: 6.5, fontWeight: "700", letterSpacing: 0.65, marginTop: 1 },
  actions: { flexDirection: "row", alignItems: "center", gap: 2 },
  iconButton: { width: 37, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 20 },
  paletteButton: { borderWidth: 1, borderColor: "#247889", backgroundColor: "#124958" },
  profileButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 1, minWidth: 43, height: 40 },
  logoutButton: { width: 32, height: 40, alignItems: "center", justifyContent: "center" },
  menuBackdrop: { flex: 1, backgroundColor: "rgba(2,12,20,0.22)", alignItems: "flex-end", paddingTop: 70, paddingRight: 12 },
  dropdown: { width: 260, padding: 16, borderRadius: 10, backgroundColor: "#103847", borderWidth: 1, borderColor: "#286071", elevation: 12 },
  dropdownTitle: { color: "#F4FBFC", fontSize: 15, fontWeight: "700" },
  dropdownText: { color: "#AFC7D0", fontSize: 12, marginTop: 5 },
  dropdownDivider: { height: 1, backgroundColor: "#2B5360", marginVertical: 12 },
  dropdownAction: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
  dropdownActionText: { color: "#F4FBFC", fontSize: 13, fontWeight: "600" },
});
export default AppHeader;
