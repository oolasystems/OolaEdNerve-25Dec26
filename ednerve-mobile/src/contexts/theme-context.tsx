
/* src/contexts/theme-context.tsx */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "react-native";

import {
  getColorsWithAccent,
  type ResolvedTheme,
  type ThemeColors,
  type ThemeMode,
} from "@/constants/theme";

/* ======================================================
   TYPES
====================================================== */

export type AccentPalette =
  | "teal"
  | "blue"
  | "violet"
  | "emerald"
  | "rose"
  | "amber"
  | "custom";

export type ThemeContextType = {
  mode: ThemeMode;
  resolvedMode: ResolvedTheme;
  theme: ResolvedTheme;
  colors: ThemeColors;
  isThemeLoading: boolean;

  /* Accent palette */
  accentPalette: AccentPalette;
  accentColor: string;
  setAccentPalette: (value: AccentPalette) => Promise<void>;
  setCustomAccent: (value: string) => Promise<void>;

  /** Cycle through light → dark → system → light. */
  toggle: () => Promise<void>;

  /** Set an explicit appearance preference. */
  setMode: (mode: ThemeMode) => Promise<void>;
};

/* ======================================================
   STORAGE
====================================================== */

const THEME_STORAGE_KEY = "@oolaednerve:theme:mode";
const ACCENT_STORAGE_KEY = "@oolaednerve:theme:accent";
const CUSTOM_STORAGE_KEY = "@oolaednerve:theme:custom-accent";

const DEFAULT_CUSTOM = "#0BE0E7";

const isThemeMode = (value: string | null): value is ThemeMode =>
  value === "light" || value === "dark" || value === "system";

const isAccentPalette = (value: string | null): value is AccentPalette =>
  ["teal", "blue", "violet", "emerald", "rose", "amber", "custom"].includes(
    value ?? "",
  );

const validHex = (value: string): boolean =>
  /^#[0-9a-fA-F]{6}$/.test(value);

/* ======================================================
   ACCENT PALETTES
====================================================== */

export const ACCENT_PALETTES: {
  id: AccentPalette;
  label: string;
  color: string;
}[] = [
  { id: "teal", label: "Teal", color: "#0BE0E7" },
  { id: "blue", label: "Ocean blue", color: "#3988F5" },
  { id: "violet", label: "Violet", color: "#9870F5" },
  { id: "emerald", label: "Emerald", color: "#16A879" },
  { id: "rose", label: "Rose", color: "#E65D83" },
  { id: "amber", label: "Amber", color: "#D99124" },
];

const presetColor = (id: AccentPalette): string => {
  const found = ACCENT_PALETTES.find((item) => item.id === id);
  return found ? found.color : ACCENT_PALETTES[0].color;
};

/* ======================================================
   CONTEXT
====================================================== */

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
);

/* ======================================================
   PROVIDER
====================================================== */

type ThemeProviderProps = {
  children: ReactNode;
};

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const systemScheme = useColorScheme();

  const [mode, setModeState] = useState<ThemeMode>("system");
  const [isThemeLoading, setIsThemeLoading] = useState(true);
  const [accentPalette, setAccentPaletteState] = useState<AccentPalette>(
    "teal",
  );
  const [customAccent, setCustomAccentState] = useState<string>(DEFAULT_CUSTOM);

  /* ======================================================
     LOAD SAVED PREFERENCE
  ====================================================== */

  useEffect(() => {
    let cancelled = false;

    const loadTheme = async () => {
      try {
        const savedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);

        if (!cancelled && isThemeMode(savedMode)) {
          setModeState(savedMode);
        }

        const savedAccent = await AsyncStorage.getItem(ACCENT_STORAGE_KEY);

        if (!cancelled && isAccentPalette(savedAccent)) {
          setAccentPaletteState(savedAccent);
        }

        const savedCustom = await AsyncStorage.getItem(CUSTOM_STORAGE_KEY);

        if (!cancelled && savedCustom && validHex(savedCustom)) {
          setCustomAccentState(savedCustom);
        }
      } catch (error) {
        console.warn(
          "[Theme] Could not restore saved preference:",
          error,
        );
      } finally {
        if (!cancelled) {
          setIsThemeLoading(false);
        }
      }
    };

    void loadTheme();

    return () => {
      cancelled = true;
    };
  }, []);

  /* ======================================================
     RESOLVE ACTIVE THEME
  ====================================================== */

  const resolvedMode: ResolvedTheme =
    mode === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : mode;

  const isCustom = accentPalette === "custom";
  const accentColor: string = useMemo(
    () => (isCustom ? customAccent : presetColor(accentPalette)),
    [accentPalette, customAccent, isCustom],
  );

  /* ======================================================
     SET THEME
  ====================================================== */

  const setMode = useCallback(async (nextMode: ThemeMode) => {
    setModeState(nextMode);

    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch (error) {
      console.warn("[Theme] Could not save preference:", error);
    }
  }, []);

  /* ======================================================
     SET ACCENT PALETTE
  ====================================================== */

  const setAccentPalette = useCallback(
    async (value: AccentPalette) => {
      setAccentPaletteState(value);

      if (value === "custom") {
        setCustomAccentState(customAccent);
      }

      try {
        await AsyncStorage.setItem(ACCENT_STORAGE_KEY, value);
      } catch (error) {
        console.warn("[Theme] Could not save accent palette:", error);
      }
    },
    [customAccent],
  );

  /* ======================================================
     SET CUSTOM ACCENT
  ====================================================== */

  const setCustomAccent = useCallback(
    async (value: string) => {
      if (!validHex(value)) return;

      setCustomAccentState(value);
      setAccentPaletteState("custom");

      try {
        await AsyncStorage.setItem(CUSTOM_STORAGE_KEY, value);
        await AsyncStorage.setItem(ACCENT_STORAGE_KEY, "custom");
      } catch (error) {
        console.warn("[Theme] Could not save custom accent:", error);
      }
    },
    [],
  );

  /* ======================================================
     CYCLE THEME
  ====================================================== */

  const toggle = useCallback(async () => {
    const nextMode: ThemeMode =
      mode === "light"
        ? "dark"
        : mode === "dark"
          ? "system"
          : "light";

    await setMode(nextMode);
  }, [mode, setMode]);

  /* ======================================================
     CONTEXT VALUE
  ====================================================== */

  const value = useMemo<ThemeContextType>(
    () => ({
      mode,
      resolvedMode,
      theme: resolvedMode,
      colors: getColorsWithAccent(resolvedMode, accentColor),
      isThemeLoading,
      accentPalette,
      accentColor,
      setAccentPalette,
      setCustomAccent,
      toggle,
      setMode,
    }),
    [
      mode,
      resolvedMode,
      isThemeLoading,
      accentPalette,
      accentColor,
      setAccentPalette,
      setCustomAccent,
      toggle,
      setMode,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

/* ======================================================
   HOOK
====================================================== */

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used within ThemeProvider.",
    );
  }

  return context;
};
