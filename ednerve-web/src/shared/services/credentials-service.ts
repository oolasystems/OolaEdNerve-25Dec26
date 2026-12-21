import apiClient from "../lib/api-client";
import type { CredentialListResponse } from "../types/credential";

export const credentialsService = {
  async getCredentials(params?: { exam_id?: number; status?: string; page?: number }): Promise<CredentialListResponse> {
    const response = await apiClient.get<CredentialListResponse>("/credentials", {
      params: { page: 1, per_page: 20, ...params },
    });
    return response.data;
  },

  async issueCredentials(examId: number): Promise<{ message: string; count: number }> {
    const response = await apiClient.post(`/examinations/${examId}/credentials/issue`, {});
    return response.data;
  },

  async revokeCredential(id: number, reason: string): Promise<{ message: string }> {
    const response = await apiClient.patch(`/credentials/${id}/revoke`, { reason });
    return response.data;
  },
};
