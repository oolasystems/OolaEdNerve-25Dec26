
import { Platform, useColorScheme } from "react-native";
import {
  getReadableForeground,
  mixHex,
} from "@/lib/color";

/* ======================================================
   THEME MODE
====================================================== */

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/* ======================================================
   BRAND — OolaEdNerve Higher Education ERP
   Matches ednerve-web tokens.css: deep navy + electric teal
====================================================== */

export const lightColors = {
  // Brand
  primary: "#0BE0E7",      /* electric teal CTA (web --primary) */
  primaryForeground: "#081A2E", /* navy text on teal (web --primary-foreground) */
  secondary: "#E3EEF1",    /* web --secondary tint */
  secondaryForeground: "#081A2E",
  accent: "#E6FBFA",       /* web --accent */
  accentForeground: "#0B787C", /* web --accent-foreground */

  // Status
  success: "#16A34A",
  warning: "#D97706",
  danger: "#DC2626",
  error: "#DC2626",
  info: "#0284C7",

  // Surfaces
  appBackground: "#F4F8FA",
  background: "#F4F8FA",
  backgroundElement: "#EDF4F6",
  backgroundSelected: "#E1EAEE",
  surface: "#FFFFFF",
  card: "#FFFFFF",
  border: "#D8E3E8",
  divider: "#D8E3E8",
  disabled: "#B9CDD5",

  // Neutrals
  white: "#FFFFFF",
  lightGray: "#EDF4F6",

  // Typography
  text: "#081A2E",
  legendText: "#46586A",
  textSecondary: "#46586A",
  textMuted: "#56697A",
  textInverse: "#FFFFFF",
  textAccent: "#0B787C",

  // Shadows
  cardShadow: "rgba(8, 26, 46, 0.09)",

  // Charts
  chartFill: "#081A2E",

  // Utility colors
  red: "#DC2626",
  green: "#16A34A",
  blue: "#0284C7",
  yellow: "#D97706",

  // Navigation
  tabBg: "#FFFFFF",
  tabBorderTop: "#D8E3E8",
  tabActive: "#081A2E",
  tabActiveAlt: "#0BE0E7",
  tabInactive: "#56697A",

  // Badges
  badgeBg: "#0BE0E7",
  badgeText: "#081A2E",

  // Skeleton loaders
  skeleton: "#E1EAEE",
} as const;

/* ======================================================
   DARK MODE
====================================================== */

export const darkColors = {
  // Brand
  primary: "#0BE0E7",
  primaryForeground: "#081A2E",
  secondary: "#11304A",
  secondaryForeground: "#E8F4F8",
  accent: "#0E2A40",
  accentForeground: "#0BE0E7",
  textAccent: "#0BE0E7",

  // Status
  success: "#34D399",
  warning: "#FBBF24",
  danger: "#F87171",
  error: "#F87171",
  info: "#38BDF8",

  // Surfaces
  appBackground: "#081A2E",
  background: "#081A2E",
  backgroundElement: "#11304A",
  backgroundSelected: "#17354F",
  surface: "#0C2136",
  card: "#0C2136",
  border: "#152F47",
  divider: "#152F47",
  disabled: "#23406B",

  // Neutrals
  white: "#FFFFFF",
  lightGray: "#11304A",

  // Typography
  text: "#E8F4F8",
  legendText: "#8CA3B5",
  textSecondary: "#8CA3B5",
  textMuted: "#93A9BA",
  textInverse: "#081A2E",

  // Shadows
  cardShadow: "rgba(0, 0, 0, 0.55)",

  // Charts
  chartFill: "#E8F4F8",

  // Utility colors
  red: "#F87171",
  green: "#34D399",
  blue: "#38BDF8",
  yellow: "#FBBF24",

  // Navigation
  tabBg: "#0C2136",
  tabBorderTop: "#152F47",
  tabActive: "#0BE0E7",
  tabActiveAlt: "#3DEEF3",
  tabInactive: "#93A9BA",

  // Badges
  badgeBg: "#0BE0E7",
  badgeText: "#081A2E",

  // Skeleton loaders
  skeleton: "#11304A",
} as const;

/* ======================================================
   CHART COLORS
====================================================== */

export const CHART_COLORS = {
  violet: "#8B5CF6",
  teal: "#14B8A6",
  coral: "#F87171",
  blue: "#3B82F6",
  purple: "#8B5CF6",
  amber: "#F59E0B",
  pink: "#EC4899",
  green: "#22C55E",
  sky: "#0EA5E9",
  peach: "#FDBA74",
} as const;

/* ======================================================
   COLOR TYPES AND HELPERS
====================================================== */

export type ThemeColors = {
  [K in keyof typeof lightColors]: string;
};

export type ThemeColor = keyof ThemeColors;

export const getColors = (mode: ResolvedTheme): ThemeColors =>
  mode === "dark" ? darkColors : lightColors;

/**
 * Return theme colors with the primary/accent brand colors overridden by the
 * selected accent palette colour. Falls back to the base colours when no
 * accent override is supplied.
 */
export const getColorsWithAccent = (
  mode: ResolvedTheme,
  accentColor?: string | null,
): ThemeColors => {
  const base = getColors(mode);

  if (!accentColor) {
    return base;
  }

  /* Derive a readable foreground for the accent colour. The foreground must
   contrast with the accent itself (the filled button background), not with
   the page surface; otherwise light accents such as teal get an invisible
   label in dark mode. */
  const foreground = getReadableForeground(accentColor, accentColor);
  const isDark = mode === "dark";

  return {
    ...base,
    primary: accentColor,
    primaryForeground: foreground,
    accent: mixHex(accentColor, isDark ? "#0E2A40" : "#E6FBFA", 0.5),
    accentForeground: foreground,
    badgeBg: accentColor,
    badgeText: foreground,
    tabActiveAlt: accentColor,
  } as ThemeColors;
};

/* ------------------------------------------------------------------ */
/* HELPERS (ported from web ThemeProvider for accent contrast math)   */
/* ------------------------------------------------------------------ */

/**
 * Backward-compatible navigation colors.
 */
export const Colors = {
  light: {
    ...lightColors,
    tint: lightColors.primary,
    iconDefault: lightColors.textSecondary,
  },
  dark: {
    ...darkColors,
    tint: darkColors.primary,
    iconDefault: darkColors.textSecondary,
  },
} as const;

/* ======================================================
   SYSTEM THEME SUPPORT
====================================================== */

export function useResolvedTheme(mode: ThemeMode = "system"): ResolvedTheme {
  const systemScheme = useColorScheme();

  if (mode === "system") {
    return systemScheme === "dark" ? "dark" : "light";
  }

  return mode;
}

/* ======================================================
   FONT FAMILY TOKENS
====================================================== */

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

/* ======================================================
   SPACING AND LAYOUT
====================================================== */

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({
  ios: 50,
  android: 80,
}) ?? 0;

export const MaxContentWidth = 800;

/* ======================================================
   RADIUS TOKENS
====================================================== */

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

/* ======================================================
   ELEVATION TOKENS
====================================================== */

export const Elevation = {
  flat: 0,
  raised: 2,
  elevated: 6,
  overlay: 12,
} as const;
