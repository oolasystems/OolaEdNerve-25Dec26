import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { notificationsService } from "../../shared/services/notification-service";
import type {
  NotificationDeliveryListParams,
  NotificationListParams,
  NotificationPreferenceItem,
  NotificationTemplateListParams,
  NotificationTemplatePayload,
} from "../../shared/types/notification";

export const NOTIFICATION_KEYS = {
  all: ["notifications"] as const,
  unreadCount: ["notifications", "unread-count"] as const,
  list: (params: NotificationListParams) => ["notifications", "list", params] as const,
  preferences: ["notifications", "preferences"] as const,
  templates: (params: NotificationTemplateListParams) =>
    ["notifications", "templates", params] as const,
  deliveries: (params: NotificationDeliveryListParams) =>
    ["notifications", "deliveries", params] as const,
};

export function useUnreadNotificationCount(enabled = true) {
  return useQuery({
    queryKey: NOTIFICATION_KEYS.unreadCount,
    queryFn: () => notificationsService.getUnreadCount(),
    enabled,
    staleTime: 15_000,
    refetchInterval: 45_000,
  });
}

export function useNotificationsList(params: NotificationListParams, enabled = true) {
  return useQuery({
    queryKey: NOTIFICATION_KEYS.list(params),
    queryFn: () => notificationsService.getNotifications(params),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 10_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationsService.markAsRead(id),
    onSuccess: (result) => {
      queryClient.setQueryData(NOTIFICATION_KEYS.unreadCount, result.unread_count);
      void queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsService.markAllAsRead(),
    onSuccess: () => {
      queryClient.setQueryData(NOTIFICATION_KEYS.unreadCount, 0);
      void queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all });
    },
  });
}

export function useNotificationPreferences(enabled = true) {
  return useQuery({
    queryKey: NOTIFICATION_KEYS.preferences,
    queryFn: () => notificationsService.getPreferences(),
    enabled,
    staleTime: 30_000,
  });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      preferences: Array<Pick<NotificationPreferenceItem, "category" | "channels">>
    ) => notificationsService.updatePreferences(preferences),
    onSuccess: (data) => {
      queryClient.setQueryData(NOTIFICATION_KEYS.preferences, data);
    },
  });
}

export function useNotificationTemplates(
  params: NotificationTemplateListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: NOTIFICATION_KEYS.templates(params),
    queryFn: () => notificationsService.getTemplates(params),
    enabled,
    staleTime: 20_000,
  });
}

export function useCreateNotificationTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NotificationTemplatePayload) =>
      notificationsService.createTemplate(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications", "templates"] });
    },
  });
}

export function useUpdateNotificationTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<NotificationTemplatePayload>;
    }) => notificationsService.updateTemplate(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications", "templates"] });
    },
  });
}

export function useDeleteNotificationTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => notificationsService.deleteTemplate(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications", "templates"] });
    },
  });
}

export function useNotificationDeliveries(
  params: NotificationDeliveryListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: NOTIFICATION_KEYS.deliveries(params),
    queryFn: () => notificationsService.getDeliveries(params),
    placeholderData: keepPreviousData,
    enabled,
    staleTime: 10_000,
  });
}

export function useRetryNotificationDelivery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => notificationsService.retryDelivery(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications", "deliveries"] });
    },
  });
}
