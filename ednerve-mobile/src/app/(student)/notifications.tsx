import React, { useMemo, useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pressable, View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import {
  Section,
  StatusBadge,
  StudentEmpty,
  StudentError,
  StudentLoading,
  formatDateTime,
} from "@/modules/students/components/student-ui";
import { useAppColors } from "@/hooks/use-app-colors";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";

type Filter = "all" | "unread" | "read";

export default function NotificationsScreen() {
  const colors = useAppColors();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const query = useInfiniteQuery({
    queryKey: queryKeys.notifications.notificationsList(status, q),
    queryFn: ({ pageParam }) =>
      studentApi.getNotifications({ status, q: q || undefined, per_page: 20, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.notifications.current_page < lastPage.notifications.last_page
        ? lastPage.notifications.current_page + 1
        : undefined,
  });

  const notifications = useMemo(
    () => query.data?.pages.flatMap((page) => page.notifications.data) ?? [],
    [query.data],
  );
  const unreadCount = query.data?.pages[0]?.unread_count ?? 0;

  const markRead = useMutation({
    mutationFn: studentApi.markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list });
    },
  });

  const markAll = useMutation({
    mutationFn: studentApi.markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list });
    },
  });

  const content = (() => {
    if (query.isLoading) return <StudentLoading label="Loading notifications..." />;
    if (query.isError || !query.data) {
      return (
        <StudentError
          message={getApiErrorMessage(query.error, "Unable to load your notifications.")}
          onRetry={query.refetch}
        />
      );
    }

    return (
      <>
        <Section title="Notifications">
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <AppText style={{ color: colors.textSecondary, fontSize: 12, fontWeight: "700" }}>
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </AppText>
            {unreadCount > 0 ? (
              <Pressable
                onPress={() => markAll.mutate()}
                disabled={markAll.isPending}
                style={({ pressed }) => [
                  {
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.primary,
                    opacity: markAll.isPending ? 0.5 : pressed ? 0.7 : 1,
                  },
                ]}
                accessibilityRole="button"
              >
                <AppText style={{ color: colors.primary, fontSize: 12, fontWeight: "700" }}>
                  {markAll.isPending ? "Updating..." : "Mark all read"}
                </AppText>
              </Pressable>
            ) : null}
          </View>

        <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
          {(["all", "unread", "read"] as Filter[]).map((filter) => {
            const selected = status === filter;
            return (
              <Pressable
                key={filter}
                onPress={() => setStatus(filter)}
                style={({ pressed }) => [
                  {
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? colors.primary : colors.surface,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="button"
              >
                <AppText
                  style={{
                    color: selected ? colors.primaryForeground : colors.textSecondary,
                    fontSize: 12,
                    fontWeight: "700",
                    textTransform: "capitalize",
                  }}
                >
                  {filter}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <AppInput
          value={q}
          onChangeText={setQ}
          placeholder="Search notifications"
          style={{ marginBottom: 12 }}
        />

        {notifications.length === 0 ? (
          <StudentEmpty
            icon="bell"
            title="No notifications"
            message={
              status === "unread"
                ? "You are all caught up. No unread notifications."
                : "New institutional updates will appear here."
            }
          />
        ) : (
          notifications.map((notification) => {
            const title = notification.data.title ?? notification.data.message ?? "Notification";
            const body =
              notification.data.title && notification.data.message
                ? notification.data.message
                : "";
            const unread = !notification.read_at;
            return (
              <Pressable
                key={notification.id}
                onPress={() => {
                  if (unread && !markRead.isPending) markRead.mutate(notification.id);
                }}
                disabled={!unread || markRead.isPending}
                style={({ pressed }) => [
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
                accessibilityRole="button"
              >
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: 14,
                    padding: 14,
                    marginTop: 8,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <AppText style={{ color: colors.text, fontSize: 14, fontWeight: "800" }}>
                        {title}
                      </AppText>
                      {body ? (
                        <AppText style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 4 }}>
                          {body}
                        </AppText>
                      ) : null}
                      <AppText style={{ color: colors.textMuted, fontSize: 11, marginTop: 6 }}>
                        {formatDateTime(notification.created_at)}
                      </AppText>
                    </View>
                    <View style={{ alignItems: "flex-end", gap: 6 }}>
                      {unread ? (
                        <View
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: 5,
                            backgroundColor: colors.primary,
                          }}
                        />
                      ) : null}
                      <StatusBadge status={unread ? "unread" : "read"} />
                    </View>
                  </View>
                  {unread ? (
                    <AppText style={{ color: colors.primary, fontSize: 11, fontWeight: "700", marginTop: 8 }}>
                      {markRead.isPending ? "Marking as read..." : "Tap to mark as read"}
                    </AppText>
                  ) : null}
                </View>
              </Pressable>
            );
          })
        )}

        {query.hasNextPage ? (
          <AppButton
            title={query.isFetchingNextPage ? "Loading..." : "Load more"}
            loading={query.isFetchingNextPage}
            onPress={() => void query.fetchNextPage()}
            style={{ marginTop: 16 }}
          />
        ) : notifications.length > 0 ? (
          <AppText style={{ color: colors.textMuted, fontSize: 12, textAlign: "center", marginTop: 16 }}>
            You&apos;re all caught up.
          </AppText>
        ) : null}
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="Notifications"
      subtitle="Recent updates and announcements"
      icon="bell"
      refreshing={query.isRefetching}
      onRefresh={query.refetch}
    >
      {content}
    </StudentPage>
  );
}