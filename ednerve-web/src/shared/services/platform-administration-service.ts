import apiClient from "../lib/api-client";

import type {
  AuditLogEntry,
  AuditLogListParams,
  SystemHealth,
} from "../types/platform-administration";
import type { PaginatedResponse } from "../types/api";

export const administrationService = {
  async getAuditLogs(
    params: AuditLogListParams = {}
  ): Promise<PaginatedResponse<AuditLogEntry>> {
    const response = await apiClient.get<PaginatedResponse<AuditLogEntry>>(
      "/platform/audit-logs",
      { params }
    );

    return response.data;
  },

  async getSystemHealth(): Promise<SystemHealth> {
    const response = await apiClient.get<SystemHealth>(
      "/platform/system-health"
    );

    return response.data;
  },
};
