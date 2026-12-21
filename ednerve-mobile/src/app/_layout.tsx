import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  View,
} from "react-native";

import {
  Slot,
  usePathname,
  useRouter,
  useSegments,
} from "expo-router";

import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClientProvider } from "@tanstack/react-query";

import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "@/contexts/auth-context";
import AppHeader from "@/components/ui/app-header";
import AccessDenied from "@/components/access-denied";

import { TAB_ITEMS } from "@/constants/TAB_ITEMS";

import { ThemeProvider } from "@/contexts/theme-context";

import TabBar from "@/components/tab-bar";
import CustomDrawer from "@/components/custom-drawer";
import { AppDialogHost } from "@/components/ui/app-dialog";
import { SplashBrand } from "@/components/ui/splash-brand";

import {
  PUBLIC_ROUTES,
} from "@/constants/PUBLIC_ROUTES";

import { queryClient } from "@/lib/query";
import { canAccessRoute } from "@/lib/routes";

import {
  useStyles,
  ROOT_CONTAINER_STYLE,
} from "@/styles/styles";

/* ======================================================
   TYPES
====================================================== */

type NavigationItem = {
  name: string;
  title: string;
  roleTitles?: Partial<Record<string, string>>;
};

/* ======================================================
   HELPERS
====================================================== */

/**
 * Extract normalized role name from the authenticated user.
 *
 * Supports:
 * - "student"
 * - { code: "student" }
 */
function getRoleName(role: unknown): string {
  if (typeof role === "string") {
    return role.trim().toLowerCase();
  }

  if (typeof role === "object" && role !== null && "code" in role) {
    const code = (role as { code?: unknown }).code;

    return typeof code === "string"
      ? code.trim().toLowerCase()
      : "";
  }

  return "";
}

function normalizeRoute(name: string): string {
  if (name.startsWith("/")) {
    return name.length > 1
      ? name.replace(/\/+$/, "")
      : "/";
  }

  return `/${name
    .replace(/[()]/g, "")
    .replace(/^\/+|\/+$/g, "")}`;
}

/**
 * Resolve header title from tab and drawer configurations.
 */
function getRouteTitle(
  pathname: string,
  role: string,
): string {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";

  const items: NavigationItem[] = [
    ...TAB_ITEMS,
  ];

  const matchingItem = items
    .filter((item) => {
      if (
        item.name === "logout" ||
        item.name === "menu" ||
        item.name === "(menu)"
      ) {
        return false;
      }

      const itemPath = normalizeRoute(item.name);

      return (
        normalizedPath === itemPath ||
        normalizedPath.startsWith(`${itemPath}/`)
      );
    })
    .sort(
      (a, b) =>
        normalizeRoute(b.name).length -
        normalizeRoute(a.name).length,
    )[0];

  if (matchingItem) {
    const roleTitle = matchingItem.roleTitles?.[role];

    return (roleTitle ?? matchingItem.title).toUpperCase();
  }

  const segment = normalizedPath
    .split("/")
    .filter(Boolean)
    .pop();

  if (!segment) {
    return "OOLAEDNERVE";
  }

  const knownTitles: Record<string, string> = {
    dashboard: "DASHBOARD",
    academics: "ACADEMICS",
    attendance: "ATTENDANCE",
    examinations: "EXAMINATIONS",
    finance: "FEES",
    documents: "DOCUMENTS",
    profile: "PROFILE",
    settings: "SETTINGS",
    login: "LOGIN",
  };

  return (
    knownTitles[segment] ??
    segment.replace(/[-_]/g, " ").toUpperCase()
  );
}

/* ======================================================
   APP SHELL
====================================================== */

function AppShell() {
  const styles = useStyles();

  const {
    isLoading,
    isAuthenticated,
    user,
    postAuthRoute,
  } = useAuth();

  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();

  const [drawerOpen, setDrawerOpen] = useState(false);

  /* ----------------------------------------------------
     ROUTE CLASSIFICATION
  ---------------------------------------------------- */

  const isAuthRoute = segments[0] === "(auth)";

  const isLandingPath = pathname === "/";

  const isPublicPath = PUBLIC_ROUTES.some(
    (path) =>
      pathname === path ||
      (path !== "/" && pathname.startsWith(`${path}/`)),
  );

  const isSharedBookingPath = false;

  /**
   * Public-facing experience:
   * - Landing page
   *
   * Accessible to guests and authenticated users.
   */
  const isPublicExperiencePath = isLandingPath;

  const role = getRoleName(user?.active_role_assignments?.[0]?.role);
  const canAccess = canAccessRoute(user, pathname);

  const headerTitle = useMemo(
    () => getRouteTitle(pathname, role),
    [pathname, role],
  );

  /* ----------------------------------------------------
     AUTHENTICATION ROUTING
  ---------------------------------------------------- */

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!isAuthenticated) {
      if (
        !isAuthRoute &&
        !isPublicPath &&
        !isSharedBookingPath
      ) {
        router.replace("/splash");
      }

      return;
    }

    /**
     * Authenticated users should not remain on login,
     * or other guest-only authentication screens.
     */
    if (
      isAuthRoute ||
      (
        isPublicPath &&
        !isSharedBookingPath &&
        !isLandingPath
      )
    ) {
      router.replace(
        (
          postAuthRoute ??
          "/dashboard"
        ) as never,
      );
    }
  }, [
    isLoading,
    isAuthenticated,
    isAuthRoute,
    isPublicPath,
    isSharedBookingPath,
    isLandingPath,
    role,
    postAuthRoute,
    router,
  ]);

  /* ----------------------------------------------------
     CLOSE DRAWER WHEN ROUTE CHANGES
  ---------------------------------------------------- */

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setDrawerOpen(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  /* ----------------------------------------------------
     LOADING STATE
  ---------------------------------------------------- */

  if (isLoading) {
    return <SplashBrand />;
  }

  /* ----------------------------------------------------
     GUEST ACCESS
  ---------------------------------------------------- */

  if (!isAuthenticated) {
    if (
      !isAuthRoute &&
      !isPublicPath &&
      !isSharedBookingPath
    ) {
      return (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={styles.welcome.color}
            />
          </View>
        </SafeAreaView>
      );
    }

    /**
     * Guests use their own public screens and navigation.
     */
    return (
      <SafeAreaView
        style={styles.safeArea}
        edges={["top", "bottom"]}
      >
        <Slot />
      </SafeAreaView>
    );
  }

  /* ----------------------------------------------------
     AUTHENTICATED USER REDIRECTION
  ---------------------------------------------------- */

  if (
    isAuthRoute ||
    (
      isPublicPath &&
      !isSharedBookingPath &&
      !isLandingPath
    )
  ) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={styles.welcome.color}
          />
        </View>
      </SafeAreaView>
    );
  }

  /* ----------------------------------------------------
     PUBLIC EXPERIENCE FOR AUTHENTICATED USERS
  ---------------------------------------------------- */

  if (
    isPublicExperiencePath ||
    (
      isAuthenticated &&
      !isAuthRoute &&
      !isPublicPath &&
      !canAccess
    )
  ) {
    if (isPublicExperiencePath) {
      return (
        <SafeAreaView
          style={styles.safeArea}
          edges={["top", "bottom"]}
        >
          <Slot />
        </SafeAreaView>
      );
    }

    return <AccessDenied />;
  }

  /* ----------------------------------------------------
     AUTHENTICATED APPLICATION
---------------------------------------------------- */

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={["top", "bottom"]}
    >
      <View style={styles.appContainer}>
        <AppHeader title={headerTitle} onMenuPress={() => setDrawerOpen(true)} />

        <View style={styles.content}>
          <Slot />
        </View>

        <TabBar
          onMenuPress={() => setDrawerOpen(true)}
        />

        {drawerOpen && (
          <CustomDrawer
            onClose={() => setDrawerOpen(false)}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

/* ======================================================
   ROOT LAYOUT
====================================================== */

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={ROOT_CONTAINER_STYLE}>
        <SafeAreaProvider>
          <AuthProvider>
            <ThemeProvider>
              <>
                <AppShell />
                <AppDialogHost visible={false} onClose={() => {}}>
                  <View />
                </AppDialogHost>
              </>
            </ThemeProvider>
          </AuthProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
