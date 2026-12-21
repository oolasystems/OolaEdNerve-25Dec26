import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { useAppColors } from "@/hooks/use-app-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "small" | "circular" | "otp";
  style?: StyleProp<ViewStyle>;
  titleColor?: string;
  icon?: string;
};

export function AppButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
  titleColor,
  icon,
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
        <View style={styles.content}>
          {icon ? (
            <IconSymbol
              name={icon}
              size={18}
              color={titleColor ?? colors.primaryForeground}
            />
          ) : null}
          <Text
            allowFontScaling
            style={[
              styles.title,
              { color: titleColor ?? colors.primaryForeground },
            ]}
          >
            {title}
          </Text>
        </View>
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
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
});
