import React, { useCallback, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppText } from "@/components/ui/app-text";
import {
  institutionNavigation,
  platformNavigation,
  studentNavigation,
} from "@/config/navigation";
import { canAccessRoute } from "@/lib/routes";
import type { NavigationAreaConfig, NavigationSection } from "@/config/navigation";

type Props = { onClose: () => void };

function getRoleName(role: unknown): string {
  if (typeof role === "string") return role.trim().toLowerCase();
  if (typeof role === "object" && role !== null && "code" in role) {
    const code = (role as { code?: unknown }).code;
    return typeof code === "string" ? code.trim().toLowerCase() : "";
  }
  return "";
}

function hasPermission(
  permissions: readonly string[] | undefined,
  required: readonly string[] | undefined,
  permissionPayloadAvailable: boolean,
) {
  if (!required?.length) return true;
  // Some API responses omit the flattened permissions array. Keep the menu
  // discoverable in that case; protected API requests remain server-authorized.
  if (!permissionPayloadAvailable) return true;
  if (!permissions?.length) return false;
  return required.some((permission) => permissions.includes(permission));
}

function normalizeRoute(route: string) {
  return route.startsWith("/") ? (route.length > 1 ? route.replace(/\/+$/, "") : "/")
    : `/${route.replace(/[()]/g, "").replace(/^\/+|\/+$/g, "")}`;
}

const CustomDrawer: React.FC<Props> = ({ onClose }) => {
  const router = useRouter();
  const pathname = usePathname();
  const colors = useAppColors();
  const { user, logout } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isStudent = !!user?.student_profile;
  const role = getRoleName(user?.active_role_assignments?.[0]?.role);
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);
  const permissionPayloadAvailable = Array.isArray(user?.permissions);
  const isPlatform = role === "superadmin";
  const areas = isStudent
    ? studentNavigation
    : isPlatform
      ? platformNavigation
      : institutionNavigation;

  const filteredAreas = useMemo(() => areas.map((area) => {
    if (!hasPermission(permissions, area.permissions, permissionPayloadAvailable)) return null;
    const sections = area.sections.map((section, sectionIndex) => {
      const items = section.items.filter((item) => {
        const accountType = isStudent
          ? "student"
          : isPlatform
            ? "platform"
            : "institution";
        return (
          (!item.accountTypes?.length || item.accountTypes.includes(accountType)) &&
          hasPermission(permissions, item.permissions, permissionPayloadAvailable) &&
          (!isStudent || canAccessRoute(user, item.route))
        );
      });
      return items.length ? { ...section, items } : null;
    }).filter((section): section is NavigationSection => section !== null);
    return sections.length ? { ...area, sections } : null;
  }).filter((area): area is NavigationAreaConfig => area !== null), [areas, permissions, permissionPayloadAvailable, isStudent, isPlatform, user]);

  const routeMatches = useCallback((route: string) => {
    const normalized = normalizeRoute(route);
    return pathname === normalized || pathname.startsWith(`${normalized}/`);
  }, [pathname]);

  const currentArea = filteredAreas.find((area) =>
    area.sections.some((section) => section.items.some((item) => routeMatches(item.route)))
  )?.id;

  const [expandedArea, setExpandedArea] = useState<string | null>(currentArea ?? null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const toggleArea = (id: string) => setExpandedArea((current) => current === id ? null : id);
  const toggleSection = (id: string, currentlyExpanded: boolean) => setExpandedSections((current) => ({ ...current, [id]: !currentlyExpanded }));

  const handleNavigate = (route: string) => {
    const normalized = normalizeRoute(route);
    if (!routeMatches(normalized)) router.push(normalized as never);
    onClose();
  };

  const handleLogout = async () => {
    try { await logout(); } finally { onClose(); }
  };

  const initials = user?.name?.split(" ").map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase() || "UE";
  const drawerWidth = Math.min(440, Math.round(width * 0.84));

  return (
    <Modal
      transparent
      visible
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
    <View style={[styles.overlay, { top: insets.top + 64, bottom: insets.bottom }]}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close navigation" />
      <View style={[styles.container, { width: drawerWidth, backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
          <AppText style={[styles.drawerTitle, { color: colors.text }]}>Navigation</AppText>
          <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button" accessibilityLabel="Close navigation">
            <IconSymbol name="x" size={20} color={colors.textMuted} />
          </Pressable>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator>
          {filteredAreas.map((area) => {
            const isOverview = area.id === "dashboard";
            const isExpanded = expandedArea === area.id;
            const areaActive = area.sections.some((section) => section.items.some((item) => routeMatches(item.route)));
            return (
              <View key={area.id} style={styles.areaBlock}>
                <Pressable
                  onPress={() => isOverview ? handleNavigate(area.sections[0]?.items[0]?.route ?? area.route) : toggleArea(area.id)}
                  style={({ pressed }) => [
                    styles.areaRow,
                    isOverview && styles.overviewRow,
                    areaActive && !isOverview && { backgroundColor: colors.backgroundSelected },
                    isOverview && { backgroundColor: colors.accent, borderColor: colors.border },
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOverview ? undefined : isExpanded, selected: areaActive }}
                >
                  <IconSymbol name={area.icon as never} size={22} color={areaActive || isOverview ? colors.primary : colors.textSecondary} />
                  <AppText style={[styles.areaLabel, { color: areaActive || isOverview ? colors.primary : colors.text }]}>
                    {isOverview ? "Overview" : area.label}
                  </AppText>
                  {!isOverview && <IconSymbol name={isExpanded ? "minus" : "plus"} size={21} color={colors.primary} />}
                </Pressable>

                {!isOverview && isExpanded && (
                  <View style={[styles.expandedArea, { borderLeftColor: colors.primary }]}>
                    {area.sections.map((section, sectionIndex) => {
                      const sectionId = `${area.id}:${section.id}`;
                      const hasSingleSection = area.sections.length === 1 && !section.collapsible;
                      const sectionExpanded = hasSingleSection || (expandedSections[sectionId] ??
                        (sectionIndex === 0 || section.items.some((item) => routeMatches(item.route))));
                      return (
                        <View key={section.id} style={styles.sectionBlock}>
                          <Pressable
                            onPress={() => hasSingleSection ? undefined : toggleSection(sectionId, sectionExpanded)}
                            style={styles.sectionHeader}
                            accessibilityRole="button"
                            accessibilityState={{ expanded: sectionExpanded }}
                          >
                            <AppText style={[styles.sectionTitle, { color: colors.textMuted }]}>{section.title}</AppText>
                            {!hasSingleSection && <IconSymbol name={sectionExpanded ? "minus" : "plus"} size={17} color={colors.primary} />}
                          </Pressable>
                          {sectionExpanded && section.items.map((item) => {
                            const active = routeMatches(item.route);
                            return (
                              <Pressable key={item.id} onPress={() => handleNavigate(item.route)}
                                style={({ pressed }) => [styles.childItem, active && { backgroundColor: colors.backgroundSelected }, pressed && styles.pressed]}
                                accessibilityRole="button" accessibilityState={{ selected: active }}>
                                <IconSymbol name={item.icon as never} size={18} color={active ? colors.primary : colors.textSecondary} />
                                <AppText numberOfLines={2} style={[styles.childLabel, { color: active ? colors.primary : colors.text }]}>{item.label}</AppText>
                              </Pressable>
                            );
                          })}
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>

        <View style={[styles.accountFooter, { borderTopColor: colors.border, backgroundColor: colors.backgroundElement }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <AppText style={styles.avatarText}>{initials}</AppText>
          </View>
          <View style={styles.accountInfo}>
            <AppText numberOfLines={1} style={[styles.accountName, { color: colors.text }]}>{user?.name ?? "User"}</AppText>
            <AppText numberOfLines={1} style={[styles.accountRole, { color: colors.textMuted }]}>{role ? role.replace(/_/g, " ").toUpperCase() : "ACCOUNT"}</AppText>
          </View>
          <Pressable onPress={handleLogout} accessibilityRole="button" accessibilityLabel="Sign out" hitSlop={8}>
            <IconSymbol name="log-out" size={20} color={colors.danger} />
          </Pressable>
        </View>
      </View>
    </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { position: "absolute", left: 0, right: 0, flexDirection: "row", zIndex: 1000, elevation: 20 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(2, 12, 20, 0.48)" },
  container: { flex: 1, maxWidth: "88%", borderRightWidth: 1, elevation: 22, shadowColor: "#000", shadowOffset: { width: 3, height: 0 }, shadowOpacity: 0.25, shadowRadius: 14 },
  drawerHeader: { minHeight: 66, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: StyleSheet.hairlineWidth },
  drawerTitle: { fontSize: 19, fontWeight: "800" },
  closeButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 22 },
  areaBlock: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(80,160,170,0.34)", paddingBottom: 8, marginBottom: 7 },
  areaRow: { minHeight: 68, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 15, borderRadius: 8 },
  overviewRow: { minHeight: 64, marginBottom: 3, borderWidth: 1 },
  areaLabel: { flex: 1, fontSize: 16, fontWeight: "700" },
  expandedArea: { marginLeft: 14, paddingLeft: 12, borderLeftWidth: 3, marginTop: 3, marginBottom: 4 },
  sectionBlock: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(80,160,170,0.25)", paddingBottom: 5, marginBottom: 4 },
  sectionHeader: { minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, gap: 8 },
  sectionTitle: { flex: 1, fontSize: 11, fontWeight: "800", letterSpacing: 0.65 },
  childItem: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, borderRadius: 6 },
  childLabel: { flex: 1, fontSize: 14, fontWeight: "600" },
  pressed: { opacity: 0.68 },
  accountFooter: { minHeight: 76, borderTopWidth: 1, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#071B2D", fontSize: 13, fontWeight: "800" },
  accountInfo: { flex: 1 },
  accountName: { fontSize: 13, fontWeight: "700" },
  accountRole: { fontSize: 10, marginTop: 3, letterSpacing: 0.5 },
});

export default CustomDrawer;
