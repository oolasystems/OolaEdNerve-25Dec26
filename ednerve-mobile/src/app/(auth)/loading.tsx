import React from "react";
import { ActivityIndicator, View } from "react-native";

import { useStyles } from "@/styles/styles";
import { useAppColors } from "@/hooks/use-app-colors";

export default function LoadingScreen() {
  const styles = useStyles();
  const COLORS = useAppColors();

  return (
    <View style={[styles.center, { backgroundColor: COLORS.background }]}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
}
