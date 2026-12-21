import apiClient from "../lib/api-client";
import type {
  AppNotification,
  NotificationDelivery,
  NotificationDeliveryListParams,
  NotificationDeliveryListResponse,
  NotificationListParams,
  NotificationListResponse,
  NotificationPreferenceItem,
  NotificationPreferencesResponse,
  NotificationTemplate,
  NotificationTemplateListParams,
  NotificationTemplatePayload,
  NotificationCategory,
} from "../types/notification";

export const notificationsService = {
  async getNotifications(
    params: NotificationListParams = {}
  ): Promise<NotificationListResponse> {
    const response = await apiClient.get<NotificationListResponse>("/notifications", {
      params,
    });
    return response.data;
  },

  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<{ unread_count: number }>(
      "/notifications/unread-count"
    );
    return response.data.unread_count ?? 0;
  },

  async markAsRead(
    id: string
  ): Promise<{ message: string; notification: AppNotification; unread_count: number }> {
    const response = await apiClient.patch<{
      message: string;
      notification: AppNotification;
      unread_count: number;
    }>(`/notifications/${id}/read`);
    return response.data;
  },

  async markAllAsRead(): Promise<{ message: string; updated: number; unread_count: number }> {
    const response = await apiClient.post<{
      message: string;
      updated: number;
      unread_count: number;
    }>("/notifications/read-all");
    return response.data;
  },

  async getPreferences(): Promise<NotificationPreferencesResponse> {
    const response = await apiClient.get<NotificationPreferencesResponse>(
      "/notifications/preferences"
    );
    return response.data;
  },

  async updatePreferences(
    preferences: Array<Pick<NotificationPreferenceItem, "category" | "channels">>
  ): Promise<NotificationPreferencesResponse> {
    const response = await apiClient.put<NotificationPreferencesResponse>(
      "/notifications/preferences",
      { preferences }
    );
    return response.data;
  },

  async getTemplates(
    params: NotificationTemplateListParams = {}
  ): Promise<{ templates: NotificationTemplate[]; categories: NotificationCategory[] }> {
    const response = await apiClient.get<{
      templates: NotificationTemplate[];
      categories: NotificationCategory[];
    }>("/notifications/templates", { params });
    return response.data;
  },

  async createTemplate(
    payload: NotificationTemplatePayload
  ): Promise<{ message: string; template: NotificationTemplate }> {
    const response = await apiClient.post<{
      message: string;
      template: NotificationTemplate;
    }>("/notifications/templates", payload);
    return response.data;
  },

  async updateTemplate(
    id: number,
    payload: Partial<NotificationTemplatePayload>
  ): Promise<{ message: string; template: NotificationTemplate }> {
    const response = await apiClient.patch<{
      message: string;
      template: NotificationTemplate;
    }>(`/notifications/templates/${id}`, payload);
    return response.data;
  },

  async deleteTemplate(id: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/notifications/templates/${id}`
    );
    return response.data;
  },

  async getDeliveries(
    params: NotificationDeliveryListParams = {}
  ): Promise<NotificationDeliveryListResponse> {
    const response = await apiClient.get<NotificationDeliveryListResponse>(
      "/notifications/deliveries",
      { params }
    );
    return response.data;
  },

  async retryDelivery(
    id: number
  ): Promise<{ message: string; delivery: NotificationDelivery }> {
    const response = await apiClient.post<{
      message: string;
      delivery: NotificationDelivery;
    }>(`/notifications/deliveries/${id}/retry`);
    return response.data;
  },
};
