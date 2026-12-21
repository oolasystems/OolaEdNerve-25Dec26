import React from "react";
import { Platform, TextInput, TextInputProps } from "react-native";
import { useAppColors } from "@/hooks/use-app-colors";

export function AppInput(props: TextInputProps) {
  const colors = useAppColors();

  const webStyle =
    Platform.OS === "web"
      ? ({
          outlineStyle: "none",
          color: colors.text,
          backgroundColor: colors.surface,
          WebkitTextFillColor: colors.text,
          caretColor: colors.primary,
          WebkitBoxShadow: `0 0 0 1000px ${colors.surface} inset`,
        } as any)
      : {};

  return (
    <TextInput
      {...props}
      placeholderTextColor={props.placeholderTextColor ?? colors.textMuted}
      selectionColor={colors.primary}
      style={[
        {
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 9,
          paddingHorizontal: 12,
          fontSize: 16,
        },
        webStyle,
        // Screen-specific layout (e.g. icon insets) must win over defaults.
        props.style,
      ]}
    />
  );
}
