import apiClient from "../lib/api-client";

export type Examiner = { id:number; examiner_type:"internal"|"external"; name:string; email:string; phone?:string|null; designation?:string|null; organisation?:string|null; department?:string|null; expertise?:string|null; qualification?:string|null; is_active:boolean; assignments_count?:number };
export type ExaminerAssignment = { id:number; examiner_id:number; examiner?:Examiner; assessment_type:string; title:string; programme?:string|null; department?:string|null; scheduled_date?:string|null; start_time?:string|null; end_time?:string|null; venue?:string|null; candidate_count:number; status:string; honorarium:string|number; ta_amount:string|number; da_amount:string|number; other_expenses:string|number; claim_status:string };
export type ExternalExaminerData = { examiners:Examiner[]; assignments:ExaminerAssignment[] };
export const externalExaminerService = {
  async list(){ return (await apiClient.get<ExternalExaminerData>("/external-examiners")).data; },
  async createExaminer(payload:Record<string,unknown>){ return (await apiClient.post("/external-examiners",payload)).data; },
  async updateExaminer(id:number,payload:Record<string,unknown>){ return (await apiClient.patch(`/external-examiners/${id}`,payload)).data; },
  async deactivateExaminer(id:number){ return (await apiClient.delete(`/external-examiners/${id}`)).data; },
  async updateAssignment(id:number,payload:Record<string,unknown>){ return (await apiClient.patch(`/external-examiner-assignments/${id}`,payload)).data; },
  async respondToInvitation(id:number,response:"accepted"|"declined",note?:string){ return (await apiClient.post(`/external-examiner-assignments/${id}/respond`,{response,note})).data; },
  async createAssignment(payload:Record<string,unknown>){ return (await apiClient.post("/external-examiner-assignments",payload)).data; },
  async transition(id:number,action:string){ return (await apiClient.post(`/external-examiner-assignments/${id}/${action}`)).data; },
  async updateClaim(id:number,payload:Record<string,unknown>){ return (await apiClient.patch(`/external-examiner-assignments/${id}/claim`,payload)).data; },
};
