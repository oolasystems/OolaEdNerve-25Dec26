
import React from "react";
import { Text, TextProps } from "react-native";
import { useAppColors } from "@/hooks/use-app-colors";

type Variant =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "subtitle"
  | "label"
  | "body"
  | "bodyBold"
  | "muted"
  | "small"
  | "tiny"
  | "error"
  | "button"
  | "link"
  | "legend"
  | "badge";

type Props = TextProps & {
  variant?: Variant;
};

export function AppText({
  variant = "body",
  style,
  children,
  ...props
}: Props) {
  const COLORS = useAppColors();

  const base = {
    color: COLORS.text,
    letterSpacing: 0.2,
  };

  const variants: Record<Variant, any> = {
    h1: {
      fontSize: 28,
      fontWeight: "800",
      letterSpacing: -0.5,
    },
    h2: {
      fontSize: 24,
      fontWeight: "700",
      letterSpacing: -0.3,
    },
    h3: {
      fontSize: 20,
      fontWeight: "700",
      letterSpacing: -0.2,
    },
    h4: {
      fontSize: 18,
      fontWeight: "600",
      letterSpacing: -0.1,
    },
    subtitle: {
      fontSize: 14,
      color: COLORS.textSecondary,
      letterSpacing: 0.4,
      fontWeight: "500",
    },
    label: {
      fontSize: 13,
      fontWeight: "600",
      color: COLORS.text,
      letterSpacing: 0.3,
      textTransform: "uppercase" as const,
    },
    body: {
      fontSize: 14,
      fontWeight: "400",
    },
    bodyBold: {
      fontSize: 14,
      fontWeight: "600",
    },
    muted: {
      fontSize: 13,
      color: COLORS.textMuted,
    },
    small: {
      fontSize: 12,
      color: COLORS.textSecondary,
    },
    tiny: {
      fontSize: 10,
      color: COLORS.textMuted,
    },
    error: {
      fontSize: 12,
      color: COLORS.danger,
      marginTop: 4,
      fontWeight: "500",
    },
    button: {
      fontSize: 15,
      fontWeight: "600",
      color: COLORS.badgeText,
      letterSpacing: 0.4,
    },
    link: {
      color: COLORS.primary,
      fontWeight: "600",
      textDecorationLine: "underline",
    },
    legend: {
      fontSize: 12,
      color: COLORS.textSecondary,
    },
    badge: {
      fontSize: 11,
      fontWeight: "700",
      color: COLORS.badgeText,
      letterSpacing: 0.3,
      textTransform: "uppercase" as const,
    },
  };

  return (
    <Text
      {...props}
      style={[base, variants[variant], style]}
    >
      {children}
    </Text>
  );
}
