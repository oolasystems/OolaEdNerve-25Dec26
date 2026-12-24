import apiClient from "../lib/api-client";

import type { ExternalExaminerData, ExaminerProfileInput } from "../types/external-examiner";
export type { Examiner, ExaminerAssignment, ExternalExaminerData } from "../types/external-examiner";
export const externalExaminerService = {
  async inviteExternalPerson(payload:{name:string;email:string;role_code:"external_examiner"|"visiting_faculty";phone?:string;designation?:string;organisation?:string}){ return (await apiClient.post("/external-people/invitations",payload)).data; },
  async list(){ return (await apiClient.get<ExternalExaminerData>("/external-examiners")).data; },
  async createExaminer(payload:Record<string,unknown>){ return (await apiClient.post("/external-examiners",payload)).data; },
  async updateExaminer(id:number,payload:Partial<ExaminerProfileInput> & { is_active?: boolean }){ return (await apiClient.patch(`/external-examiners/${id}`,payload)).data; },
  async deactivateExaminer(id:number){ return (await apiClient.delete(`/external-examiners/${id}`)).data; },
  async verifyExternalProfile(id:number, decision:"verified"|"return", note?:string){ return (await apiClient.patch(`/external-people/${id}/verify-profile`, {decision, note})).data; },
  async updateAssignment(id:number,payload:Record<string,unknown>){ return (await apiClient.patch(`/external-examiner-assignments/${id}`,payload)).data; },
  async respondToInvitation(id:number,response:"accepted"|"declined",note?:string){ return (await apiClient.post(`/external-examiner-assignments/${id}/respond`,{response,note})).data; },
  async createAssignment(payload:Record<string,unknown>){ return (await apiClient.post("/external-examiner-assignments",payload)).data; },
  async transition(id:number,action:string){ return (await apiClient.post(`/external-examiner-assignments/${id}/${action}`)).data; },
  async updateClaim(id:number,payload:Record<string,unknown>){ return (await apiClient.patch(`/external-examiner-assignments/${id}/claim`,payload)).data; },
};
