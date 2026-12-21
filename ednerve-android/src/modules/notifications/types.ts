export interface NotificationCategory {
  key: string;
  label: string;
  description: string;
  default_channels: {
    in_app: boolean;
    email: boolean;
  };
}

export interface NotificationDataPayload {
  category?: string;
  template_key?: string;
  title?: string;
  body?: string;
  action_url?: string | null;
  action_label?: string | null;
  metadata?: Record<string, unknown>;
}

export interface AppNotification {
  id: string;
  institution_id: number | null;
  notifiable_type: string;
  notifiable_id: number;
  type: string;
  data: NotificationDataPayload;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  current_page: number;
  data: T[];
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface NotificationListParams {
  page?: number;
  per_page?: number;
  status?: "all" | "unread" | "read";
  category?: string;
  q?: string;
}

export interface NotificationListResponse {
  notifications: PaginatedResponse<AppNotification>;
  unread_count: number;
  categories: NotificationCategory[];
}

export interface NotificationPreferenceItem {
  category: string;
  label: string;
  description: string;
  channels: {
    in_app: boolean;
    email: boolean;
  };
}

export interface NotificationPreferencesResponse {
  preferences: NotificationPreferenceItem[];
  editable: boolean;
}

export type NotificationChannel = "in_app" | "email" | "both";

export interface NotificationTemplate {
  id: number;
  institution_id: number;
  key: string;
  category: string;
  name: string;
  channel: NotificationChannel;
  subject: string | null;
  title: string | null;
  body: string | null;
  variables: string[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationTemplateListParams {
  category?: string;
  channel?: string;
  is_active?: boolean;
  q?: string;
}

export interface NotificationTemplatePayload {
  key?: string;
  category: string;
  name: string;
  channel: NotificationChannel;
  subject?: string | null;
  title: string;
  body: string;
  variables?: string[];
  is_active: boolean;
}

export type DeliveryStatus = "pending" | "sent" | "failed" | "skipped";

export interface NotificationDelivery {
  id: number;
  institution_id: number;
  notification_id: string | null;
  user_id: number | null;
  channel: "in_app" | "email";
  status: DeliveryStatus;
  dedupe_key: string | null;
  template_key: string | null;
  category: string | null;
  to_email: string | null;
  subject: string | null;
  body: string | null;
  provider: string | null;
  error_message: string | null;
  attempts: number;
  max_attempts: number;
  last_attempted_at: string | null;
  next_retry_at: string | null;
  sent_at: string | null;
  created_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
  } | null;
}

export interface NotificationDeliveryListParams {
  page?: number;
  per_page?: number;
  status?: string;
  channel?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  q?: string;
}

export interface NotificationDeliverySummary {
  total: number;
  sent: number;
  failed: number;
  pending: number;
  skipped: number;
}

export interface NotificationDeliveryListResponse {
  deliveries: PaginatedResponse<NotificationDelivery>;
  summary: NotificationDeliverySummary;
  categories: NotificationCategory[];
}
