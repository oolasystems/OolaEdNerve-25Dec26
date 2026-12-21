import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { AppButton } from "@/components/ui/app-button";
import { useAppColors } from "@/hooks/use-app-colors";
import { ROUTES } from "@/lib/routes";

export default function AccessDenied() {
  const router = useRouter();
  const colors = useAppColors();

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <AppText variant="h3" style={styles.title}>
          Access denied
        </AppText>
        <AppText
          style={[styles.body, { color: colors.textSecondary }]}
        >
          You do not have access to this workspace. Return to your role
          home to continue.
        </AppText>
        <AppButton
          title="Go to dashboard"
          onPress={() => router.replace(ROUTES.dashboard)}
          style={styles.button}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    padding: 20,
    justifyContent: "center",
    maxWidth: 900,
    width: "100%",
    alignSelf: "center",
  },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 22,
  },
  title: { marginBottom: 10 },
  body: { fontSize: 14, lineHeight: 21, marginBottom: 20 },
  button: { alignSelf: "flex-start" },
});