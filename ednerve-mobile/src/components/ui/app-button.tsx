import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";
import { useAppColors } from "@/hooks/use-app-colors";

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "small" | "circular" | "otp";
  style?: StyleProp<ViewStyle>;
  titleColor?: string;
};

export function AppButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
  titleColor,
}: Props) {
  const colors = useAppColors();
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.primary, opacity: inactive ? 0.65 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={titleColor ?? colors.primaryForeground} />
      ) : (
        <Text
          allowFontScaling
          style={[
            styles.title,
            { color: titleColor ?? colors.primaryForeground },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
    includeFontPadding: true,
  },
});
