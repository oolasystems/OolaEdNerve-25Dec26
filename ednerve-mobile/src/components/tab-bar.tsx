
import React, { useCallback, useMemo } from "react";
import {
  Pressable,
  Text,
  View,
} from "react-native";
import { usePathname, useRouter } from "expo-router";

import { TAB_ITEMS } from "@/constants/TAB_ITEMS";
import { useAuth } from "@/contexts/auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { canAccessRoute } from "@/lib/routes";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useStyles } from "@/styles/styles";

type Props = {
  onMenuPress?: () => void;
};

type TabBarItem = {
  name: string;
  title: string;
  icon: string;
  roles: readonly string[];
  roleTitles?: Record<string, string>;
  badgeCount?: number;
  type?: "menu";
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

function getItemTitle(
  item: TabBarItem,
  role: string,
): string {
  return item.roleTitles?.[role] ?? item.title;
}

const isMenuItem = (item: TabBarItem): boolean =>
  item.type === "menu" ||
  item.name === "menu" ||
  item.name === "(menu)";

function normalizeRoute(name: string): string {
  if (name.startsWith("/")) {
    return name.length > 1 ? name.replace(/\/+$/, "") : "/";
  }

  return `/${name.replace(/[()]/g, "").replace(/^\/+|\/+$/g, "")}`;
}

const TabBar: React.FC<Props> = ({ onMenuPress }) => {
  const styles = useStyles();
  const router = useRouter();
  const pathname = usePathname();
  const colors = useAppColors();
  const { user } = useAuth();

  const role = getRoleName(user?.active_role_assignments?.[0]?.role);

  const items = useMemo(
    () =>
      (TAB_ITEMS as readonly TabBarItem[])
        .filter((item) =>
          item.roles.some((allowedRole) => String(allowedRole) === role) &&
          (!user?.student_profile || canAccessRoute(user, item.name))
        )
        .map((item) => ({
          ...item,
          title: getItemTitle(item, role),
        })),
    [role, user],
  );

  const isRouteActive = useCallback(
    (name: string): boolean => {
      if (name === "menu" || name === "(menu)" || !name) {
        return false;
      }

      const route = normalizeRoute(name);
      return pathname === route || pathname.startsWith(`${route}/`);
    },
    [pathname],
  );

  const handlePress = useCallback(
    (item: TabBarItem) => {
      if (isMenuItem(item)) {
        onMenuPress?.();
        return;
      }

      const route = normalizeRoute(item.name);
      if (!isRouteActive(route)) {
        router.push(route as never);
      }
    },
    [isRouteActive, onMenuPress, router],
  );

  return (
    <View style={styles.tabBarContainer}>
      {items.map((item) => {
        const isMenu = isMenuItem(item);
        const isActive = !isMenu && isRouteActive(item.name);
        const badgeCount = Math.max(0, item.badgeCount ?? 0);
        const color = isActive ? colors.tabActive : colors.tabInactive;

          return (
            <Pressable
              key={item.name}
              style={({ pressed }) => [
                styles.tabBarItem,
                pressed && styles.tabBarPressed,
              ]}
              onPress={() => handlePress(item)}
              accessibilityRole="button"
              accessibilityLabel={
                badgeCount > 0 && !isMenu
                  ? `${item.title}, ${badgeCount} notifications`
                  : item.title
              }
              accessibilityState={{ selected: isActive }}
              hitSlop={4}
            >
              <View style={styles.tabBarIconWrapper}>
                <IconSymbol
                  name={item.icon as never}
                  size={22}
                  color={color}
                />

                {badgeCount > 0 && !isMenu && (
                  <View
                    style={[
                      styles.tabBarBadge,
                      { backgroundColor: colors.badgeBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabBarBadgeText,
                        { color: colors.badgeText },
                      ]}
                    >
                      {badgeCount > 9 ? "9+" : badgeCount}
                    </Text>
                  </View>
                )}
              </View>

              <Text
                numberOfLines={1}
                style={[
                  styles.tabBarLabel,
                  {
                    color,
                    fontWeight: isActive ? "700" : "500",
                    fontSize: isActive ? 11 : 10.5,
                  },
                ]}
              >
                {item.title}
              </Text>

              {isActive && !isMenu && (
                <View
                  style={[
                    styles.activeIndicator,
                    { backgroundColor: colors.primary },
                  ]}
                />
              )}
            </Pressable>
          );
      })}
    </View>
  );
};

export default TabBar;
