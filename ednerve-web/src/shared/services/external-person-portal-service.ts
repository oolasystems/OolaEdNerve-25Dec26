import apiClient from "../lib/api-client";
import type { ExternalExaminerProfile, ExternalExaminerProfileInput } from "../types/external-examiner";

export type { ExternalExaminerProfile, ExternalExaminerProfileInput } from "../types/external-examiner";

export const externalPersonPortalService = {
  async profile() {
    return (await apiClient.get<{ profile: ExternalExaminerProfile; roles: string[] }>("/external-portal/me")).data;
  },
  async updateProfile(payload: ExternalExaminerProfileInput) {
    return (await apiClient.put<{ profile: ExternalExaminerProfile; message: string }>("/external-portal/profile", payload)).data;
  },
};
