import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { IconSymbol } from "./icon-symbol";
import { AppText } from "@/components/ui/app-text";
import { ThemeSettingsPanel } from "./theme-settings-panel";
import { BrandLogo } from "@/components/brand-logo";

type Props = { title: string; onMenuPress?: () => void };
type HeaderMenu = "help" | "profile" | "notifications" | null;

const AppHeader: React.FC<Props> = ({ onMenuPress }) => {
  const router = useRouter();
  const colors = useAppColors();
  const { width } = useWindowDimensions();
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
  const activeRole = user?.active_role_assignments?.[0]?.role;
  const roleLabel = typeof activeRole === "string"
    ? activeRole
    : activeRole && typeof activeRole === "object" && "name" in activeRole
      ? String((activeRole as { name?: unknown }).name ?? "")
      : activeRole && typeof activeRole === "object" && "code" in activeRole
        ? String((activeRole as { code?: unknown }).code ?? "")
        : "";
  const isStudent = !!user?.student_profile;

  return (
    <View style={[styles.container, { backgroundColor: colors.backgroundElement, borderBottomColor: colors.border }]}>
      <View style={styles.leftSection}>
        <Pressable onPress={onMenuPress} accessibilityRole="button"
          accessibilityLabel="Open navigation menu" hitSlop={8} style={styles.menuButton}>
          <IconSymbol name="menu" size={27} color={colors.primary} />
        </Pressable>
        <View style={[styles.brandWrap, { width: width < 390 ? 124 : width < 430 ? 142 : 158 }]}>
          <BrandLogo width={width < 390 ? 124 : width < 430 ? 142 : 158} compact />
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={() => setActiveMenu(activeMenu === "notifications" ? null : "notifications")}
          accessibilityRole="button" accessibilityLabel="Notifications" style={styles.actionButton}>
          <IconSymbol name="bell" size={21} color={colors.textSecondary} />
        </Pressable>
        <Pressable onPress={() => { setActiveMenu(null); setThemePanelOpen(true); }}
          accessibilityRole="button" accessibilityLabel="Appearance and colour palette"
          style={[styles.actionButton, styles.paletteButton, { borderColor: colors.border, backgroundColor: colors.backgroundSelected }]}>
          <IconSymbol name="palette" size={21} color={colors.primary} />
        </Pressable>
        <Pressable onPress={() => setActiveMenu(activeMenu === "help" ? null : "help")}
          accessibilityRole="button" accessibilityLabel="Help and support" style={styles.actionButton}>
          <IconSymbol name="circle-help" size={21} color={colors.textSecondary} />
        </Pressable>
        <Pressable onPress={() => setActiveMenu(activeMenu === "profile" ? null : "profile")}
          accessibilityRole="button" accessibilityLabel="Account menu" style={styles.profileButton}>
          <IconSymbol name="circle-user-round" size={25} color={colors.textSecondary} />
          <IconSymbol name="chevron-down" size={14} color={colors.textSecondary} />
        </Pressable>
      </View>

      {activeMenu !== null && (
        <Modal transparent visible animationType="fade" onRequestClose={() => setActiveMenu(null)} statusBarTranslucent>
          <Pressable style={styles.menuBackdrop} onPress={() => setActiveMenu(null)}>
            <Pressable style={[styles.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={(event) => event.stopPropagation()}>
              {activeMenu === "help" ? (
                <>
                  <AppText style={[styles.dropdownTitle, { color: colors.text }]}>Help & Support</AppText>
                  <AppText style={[styles.dropdownText, { color: colors.textMuted }]}>Help resources will be available here.</AppText>
                </>
              ) : activeMenu === "notifications" ? (
                <>
                  <AppText style={[styles.dropdownTitle, { color: colors.text }]}>Notifications</AppText>
                  <AppText style={[styles.dropdownText, { color: colors.textMuted }]}>You are all caught up.</AppText>
                </>
              ) : (
                <>
                  <View style={styles.profileSummary}>
                    <View style={[styles.profileAvatar, { backgroundColor: colors.accent }]}>
                      <IconSymbol name="user-round" size={22} color={colors.primary} />
                    </View>
                    <View style={styles.profileIdentity}>
                      <AppText numberOfLines={1} style={[styles.dropdownTitle, { color: colors.text }]}>{displayName}</AppText>
                      {!!user?.email && <AppText numberOfLines={1} style={[styles.dropdownText, { color: colors.textMuted }]}>{user.email}</AppText>}
                      {!!roleLabel && <AppText numberOfLines={1} style={[styles.dropdownRole, { color: colors.textMuted }]}>{roleLabel.replace(/_/g, " ")}</AppText>}
                    </View>
                  </View>
                  <View style={[styles.dropdownDivider, { backgroundColor: colors.border }]} />
                  {isStudent && (
                    <Pressable onPress={() => { setActiveMenu(null); router.push("/profile" as never); }} style={styles.dropdownAction}>
                      <IconSymbol name="user-round" size={19} color={colors.textSecondary} />
                      <AppText style={[styles.dropdownActionText, { color: colors.text }]}>My Profile</AppText>
                    </Pressable>
                  )}
                  <Pressable onPress={handleLogout} style={styles.dropdownAction} disabled={isLoggingOut}>
                    {isLoggingOut ? <ActivityIndicator size="small" color={colors.danger} /> :
                      <IconSymbol name="log-out" size={19} color={colors.danger} />}
                    <AppText style={[styles.dropdownActionText, { color: colors.danger }]}>Sign Out</AppText>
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
  container: { minHeight: 64, width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, zIndex: 20, elevation: 5 },
  leftSection: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: 10 },
  menuButton: { width: 42, height: 44, alignItems: "center", justifyContent: "center" },
  brandWrap: { justifyContent: "center", minWidth: 0 },
  actions: { flexDirection: "row", alignItems: "center", gap: 2 },
  actionButton: { width: 34, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 20 },
  paletteButton: { width: 42, height: 42, borderWidth: 1, borderRadius: 22 },
  profileButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 1, minWidth: 43, height: 40 },
  menuBackdrop: { flex: 1, backgroundColor: "rgba(2,12,20,0.22)", alignItems: "flex-end", paddingTop: 72, paddingRight: 10 },
  dropdown: { width: 300, maxWidth: "94%", padding: 16, borderRadius: 12, borderWidth: 1, elevation: 18, shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.24, shadowRadius: 16 },
  profileSummary: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 3 },
  profileAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  profileIdentity: { flex: 1, minWidth: 0 },
  dropdownTitle: { fontSize: 15, fontWeight: "800" },
  dropdownText: { fontSize: 12, marginTop: 5 },
  dropdownRole: { fontSize: 11, textTransform: "capitalize", marginTop: 4 },
  dropdownDivider: { height: 1, marginVertical: 12 },
  dropdownAction: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 42, paddingVertical: 8, paddingHorizontal: 2 },
  dropdownActionText: { fontSize: 14, fontWeight: "600" },
});

export default AppHeader;
