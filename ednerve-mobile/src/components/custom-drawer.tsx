
import React, { useCallback, useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { usePathname, useRouter } from "expo-router";

import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { AppText } from "@/components/ui/app-text";

import {
  institutionNavigation,
  studentNavigation,
} from "@/config/navigation";
import type {
  NavigationAreaConfig,
  NavigationSection,
} from "@/config/navigation";

type Props = {
  onClose: () => void;
};

function getRoleName(role: unknown): string {
  if (typeof role === "string") {
    return role.trim().toLowerCase();
  }

  if (typeof role === "object" && role !== null && "code" in role) {
    const code = (role as { code?: unknown }).code;
    return typeof code === "string" ? code.trim().toLowerCase() : "";
  }

  return "";
}

function hasPermission(
  permissions: readonly string[] | undefined,
  required: readonly string[] | undefined,
): boolean {
  if (!required || required.length === 0) {
    return true;
  }
  if (!permissions || permissions.length === 0) {
    return false;
  }
  return required.some((p) => permissions.includes(p));
}

function normalizeRoute(name: string): string {
  if (name.startsWith("/")) {
    return name.length > 1 ? name.replace(/\/+$/, "") : "/";
  }

  return `/${name.replace(/[()]/g, "").replace(/^\/+|\/+$/g, "")}`;
}

const CustomDrawer: React.FC<Props> = ({ onClose }) => {
  const router = useRouter();
  const pathname = usePathname();
  const colors = useAppColors();
  const { user, logout } = useAuth();

  const role = getRoleName(user?.active_role_assignments?.[0]?.role);
  const isStudent = !!user?.student_profile;

  const permissions: readonly string[] = useMemo(
    () => user?.permissions ?? [],
    [user?.permissions],
  );

  /* ----------------------------------------------------
     SELECT NAVIGATION CONFIG BY ACCOUNT TYPE
  ---------------------------------------------------- */

  const areas = useMemo(() => {
    if (isStudent) {
      return studentNavigation;
    }
    return institutionNavigation;
  }, [isStudent]);

  /* ----------------------------------------------------
     FILTER AREAS / SECTIONS / ITEMS BY PERMISSIONS
  ---------------------------------------------------- */

  const filteredAreas = useMemo(() => {
    return areas
      .map((area) => {
        if (!hasPermission(permissions, area.permissions)) {
          return null;
        }

        const sections = area.sections
          .map((section) => {
            const items = section.items.filter((item) => {
              const accountTypeMatch =
                !item.accountTypes ||
                item.accountTypes.includes("institution") ||
                (isStudent && item.accountTypes.includes("student")) ||
                (!isStudent && item.accountTypes.includes("institution"));

              return (
                accountTypeMatch && hasPermission(permissions, item.permissions)
              );
            });

            if (items.length === 0) {
              return null;
            }

            return { ...section, items };
          })
          .filter((section): section is NavigationSection => section !== null);

        if (sections.length === 0) {
          return null;
        }

        return { ...area, sections };
      })
      .filter((area): area is NavigationAreaConfig => area !== null);
  }, [areas, permissions, isStudent]);

  /* ----------------------------------------------------
     ACTIVE ROUTE
  ---------------------------------------------------- */

  const isRouteActive = useCallback(
    (route: string): boolean => {
      const normalized = normalizeRoute(route);
      return pathname === normalized || pathname.startsWith(`${normalized}/`);
    },
    [pathname],
  );

  /* ----------------------------------------------------
     HANDLERS
  ---------------------------------------------------- */

  const handlePress = useCallback(
    (route: string) => {
      const normalized = normalizeRoute(route);
      if (!isRouteActive(normalized)) {
        router.push(normalized as never);
      }
      onClose();
    },
    [isRouteActive, router, onClose],
  );

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      onClose();
    }
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((part) => part[0] ?? "")
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "UE";

  return (
    <View style={styles.overlay}>
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close menu"
      />

      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        {/* ===== PROFILE SECTION ===== */}
        <View
          style={[
            styles.profileSection,
            { backgroundColor: colors.backgroundElement },
          ]}
        >
          <View
            style={[
              styles.avatar,
              { backgroundColor: colors.primary },
            ]}
          >
            <AppText variant="badge" style={styles.avatarText}>
              {initials}
            </AppText>
          </View>
          <View style={styles.profileInfo}>
            <AppText variant="h4" numberOfLines={1} style={styles.profileName}>
              {user?.name ?? "User"}
            </AppText>
            <View
              style={[
                styles.roleBadge,
                { backgroundColor: colors.secondary },
              ]}
            >
              <AppText variant="tiny" style={styles.roleBadgeText}>
                {role === "" ? "USER" : role.toUpperCase()}
              </AppText>
            </View>
            <AppText variant="tiny" style={styles.profileEmail}>
              {user?.email ?? ""}
            </AppText>
          </View>
        </View>

        <ScrollView
          style={styles.itemsScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* ===== NAVIGATION AREAS ===== */}
          {filteredAreas.map((area) => (
            <View key={area.id} style={styles.areaGroup}>
              <AppText variant="label" style={styles.sectionLabel}>
                {area.label.toUpperCase()}
              </AppText>

              {area.sections.map((section) => (
                <View key={section.id} style={styles.sectionGroup}>
                  {section.title && (
                    <AppText
                      variant="label"
                      style={[styles.sectionLabel, styles.subSectionLabel]}
                    >
                      {section.title}
                    </AppText>
                  )}

                  {section.items.map((item) => {
                    const isActive = isRouteActive(item.route);

                    return (
                      <Pressable
                        key={item.id}
                        style={({ pressed }) => [
                          styles.item,
                          isActive && { backgroundColor: colors.backgroundSelected, borderWidth: 1, borderColor: colors.border },
                          pressed && styles.itemPressed,
                        ]}
                        onPress={() => handlePress(item.route)}
                        accessibilityRole="button"
                        accessibilityLabel={item.label}
                        accessibilityState={{ selected: isActive }}
                        hitSlop={8}
                      >
                        <View style={styles.iconContainer}>
                          <IconSymbol
                            name={item.icon}
                            size={20}
                            color={
                              isActive ? colors.primary : colors.textSecondary
                            }
                          />
                        </View>
                        <AppText
                          variant="bodyBold"
                          style={[
                            styles.itemText,
                            isActive && styles.itemTextActive,
                            { color: isActive ? colors.primary : colors.text },
                          ]}
                        >
                          {item.label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          ))}
        </ScrollView>

        {/* ===== ACCOUNT ACTIONS ===== */}
        <View style={styles.accountGroup}>
          <AppText variant="label" style={styles.sectionLabel}>
            Account
          </AppText>
          <Pressable
            style={styles.item}
            onPress={handleLogout}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            hitSlop={8}
          >
            <View style={styles.iconContainer}>
              <IconSymbol
                name="log-out-outline"
                size={20}
                color={colors.danger}
              />
            </View>
            <AppText
              variant="bodyBold"
              style={[styles.itemText, { color: colors.danger }]}
            >
              Sign out
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: "row",
    zIndex: 1000,
    elevation: 12,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  container: {
    width: 300,
    maxWidth: "85%",
    height: "100%",
    borderRightWidth: 1,
    borderRightColor: "#176071",
    elevation: 16,
    shadowColor: "rgba(15, 23, 42, 0.25)",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 16,
  },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 26,
    borderBottomWidth: 1,
    borderBottomColor: "#176071",
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "rgba(43, 76, 126, 0.3)",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  profileInfo: {
    flex: 1,
    gap: 3,
  },
  profileName: {
    fontWeight: "700",
  },
  roleBadge: {
    alignSelf: "flex-start",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  roleBadgeText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  profileEmail: {
    color: "#8A9AB0",
  },
  itemsScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: "stretch",
  },
  sectionLabel: {
    paddingHorizontal: 12,
    marginBottom: 6,
    marginTop: 10,
    color: "#8A9AB0",
  },
  subSectionLabel: {
    marginTop: 4,
  },
  areaGroup: {
    marginBottom: 8,
  },
  sectionGroup: {
    marginBottom: 10,
  },
  item: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    marginVertical: 2,
    borderRadius: 10,
    gap: 12,
  },
  iconContainer: {
    width: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  itemText: {
    flex: 1,
    fontSize: 15,
  },
  itemActive: {
    backgroundColor: "#E8EEF7",
  },
  itemTextActive: {
    fontWeight: "700",
  },
  itemPressed: {
    opacity: 0.7,
  },
  accountGroup: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#176071",
  },
});

export default CustomDrawer;
