
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";

import StudentPage from "@/modules/students/components/student-page";
import { AppButton } from "@/components/ui/app-button";
import { AppText } from "@/components/ui/app-text";
import {
  Card,
  DetailRow,
  InfoBanner,
  Section,
  StudentEmpty,
  StudentError,
  StudentLoading,
} from "@/modules/students/components/student-ui";
import { useAppColors } from "@/hooks/use-app-colors";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi, type NotificationPreferenceItem } from "@/modules/students/services/student-service";

type PreferenceChannel = "in_app" | "email";

type ChannelToggle = { in_app: boolean; email: boolean };

export default function NotificationPreferencesScreen() {
  const colors = useAppColors();

  const query = useQuery({
    queryKey: queryKeys.notifications.preferences,
    queryFn: studentApi.getNotificationPreferences,
  });

  const [toggles, setToggles] = useState<Record<string, ChannelToggle>>({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const data = query.data;
  const editable = data?.editable ?? false;
  const preferences = useMemo<NotificationPreferenceItem[]>(() => data?.preferences ?? [], [data?.preferences]);

  const hasChanges = useMemo(() => {
    return preferences.some((item) => {
      const t = toggles[item.category];
      if (!t) return false;
      return t.in_app !== item.channels.in_app || t.email !== item.channels.email;
    });
  }, [toggles, preferences]);

  const toggleChannel = (category: string, channel: PreferenceChannel, checked: boolean) => {
    setToggles((prev) => ({
      ...prev,
      [category]: { ...prev[category], [channel]: checked },
    }));
  };

  const handleSave = async () => {
    if (!hasChanges || saving) return;
    setSaving(true);
    setSaveMessage("");
    setSaveError("");
    try {
      const payload = preferences.map((item) => {
        const t = toggles[item.category];
        return {
          category: item.category,
          channels: {
            in_app: t?.in_app ?? item.channels.in_app,
            email: t?.email ?? item.channels.email,
          },
        };
      });
      await studentApi.updateNotificationPreferences(payload);
      setSaveMessage("Notification preferences saved.");
      setToggles({});
    } catch (err: unknown) {
      setSaveError(
        getApiErrorMessage(err, "Failed to update notification preferences."),
      );
    } finally {
      setSaving(false);
    }
  };

  const content = (() => {
    if (query.isLoading) return <StudentLoading label="Loading notification preferences..." />;
    if (query.isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(query.error, "Unable to load notification preferences.")}
          onRetry={query.refetch}
        />
      );
    }

    if (preferences.length === 0) {
      return (
        <StudentEmpty
          icon="bell-off"
          title="No preferences available"
          message="No notification categories are configured for your account."
        />
      );
    }

    if (!editable) {
      return (
        <>
          <InfoBanner title="Channel preferences" tone="info">
            Channel preferences are configured per institution account and cannot be
            changed from the mobile app.
          </InfoBanner>
          <Section title="Notification categories">
            {preferences.map((item: NotificationPreferenceItem) => (
              <Card key={item.category} style={{ marginTop: 8 }}>
                <DetailRow label={item.label} value={item.description} />
                <View style={{ marginTop: 8, flexDirection: "row", gap: 12 }}>
                  <Pressable style={styles.channelChip}>
                    <AppText style={styles.channelLabel}>In-App</AppText>
                    <View style={[styles.channelDot, { backgroundColor: item.channels.in_app ? colors.primary : colors.border }]} />
                  </Pressable>
                  <Pressable style={styles.channelChip}>
                    <AppText style={styles.channelLabel}>Email</AppText>
                    <View style={[styles.channelDot, { backgroundColor: item.channels.email ? colors.primary : colors.border }]} />
                  </Pressable>
                </View>
              </Card>
            ))}
          </Section>
        </>
      );
    }

    return (
      <>
        <Section title="Channel preferences">
          {preferences.map((item: NotificationPreferenceItem) => {
            const t = toggles[item.category];
            const inApp = t?.in_app ?? item.channels.in_app;
            const email = t?.email ?? item.channels.email;
            return (
              <Card key={item.category} style={{ marginTop: 8 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <View>
                    <AppText style={{ color: colors.text, fontSize: 15, fontWeight: "800" }}>{item.label}</AppText>
                    <AppText style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 2 }}>{item.description}</AppText>
                  </View>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <Pressable
                      style={({ pressed }) => [styles.channelRow, { opacity: pressed ? 0.7 : 1, borderColor: inApp ? colors.primary : colors.border }]}
                      onPress={() => toggleChannel(item.category, "in_app", !inApp)}
                    >
                      <AppText style={{ color: inApp ? colors.primary : colors.textSecondary, fontSize: 12, fontWeight: "700" }}>In-App</AppText>
                      <View style={[styles.channelDot, { backgroundColor: inApp ? colors.primary : colors.border }]} />
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [styles.channelRow, { opacity: pressed ? 0.7 : 1, borderColor: email ? colors.primary : colors.border }]}
                      onPress={() => toggleChannel(item.category, "email", !email)}
                    >
                      <AppText style={{ color: email ? colors.primary : colors.textSecondary, fontSize: 12, fontWeight: "700" }}>Email</AppText>
                      <View style={[styles.channelDot, { backgroundColor: email ? colors.primary : colors.border }]} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}
        </Section>

        {saveMessage && <InfoBanner title="Saved" tone="success">{saveMessage}</InfoBanner>}
        {saveError && <InfoBanner title="Save failed" tone="danger">{saveError}</InfoBanner>}

        <View style={{ marginTop: 16 }}>
          <AppButton
            title={saving ? "Saving…" : "Save preferences"}
            loading={saving}
            disabled={!hasChanges || saving}
            onPress={handleSave}
            style={{ marginBottom: 8 }}
          />
        </View>
      </>
    );
  })();

  return (
    <StudentPage
      title="Notification Preferences"
      subtitle="Choose how you receive notifications for each module"
      icon="sliders-horizontal"
      refreshing={query.isRefetching}
      onRefresh={query.refetch}
    >
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {content}
      </ScrollView>
    </StudentPage>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1, paddingBottom: 100 },
  content: { paddingHorizontal: 16 },
  channelChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 6,
    minWidth: 60,
    alignSelf: "flex-start",
  },
  channelLabel: { fontSize: 11, fontWeight: "700" },
  channelDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 4 },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 8,
    minWidth: 70,
    alignSelf: "flex-start",
  },
});
