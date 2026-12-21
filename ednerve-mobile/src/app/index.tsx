// src/app/index.tsx
// Root entry point. Redirects based on the current session state so the
// app never lands on a missing route (which previously returned a 404).

import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";

import { useAuth } from "@/contexts/auth-context";
import { useStyles } from "@/styles/styles";

export default function IndexRedirect() {
  const styles = useStyles();
  const router = useRouter();

  const { isLoading, isAuthenticated, postAuthRoute } = useAuth();

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (isAuthenticated) {
      router.replace((postAuthRoute ?? "/dashboard") as never);
      return;
    }

    router.replace("/(auth)/login");
  }, [isLoading, isAuthenticated, postAuthRoute, router]);

  return (
    <View
      style={[
        styles.container,
        styles.center,
        { backgroundColor: styles.safeArea.backgroundColor },
      ]}
    >
      <ActivityIndicator
        size="large"
        color={styles.welcome.color}
      />
    </View>
  );
}