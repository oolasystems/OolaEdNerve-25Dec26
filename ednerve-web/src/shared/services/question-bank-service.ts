import apiClient from "../lib/api-client";
import type { BankQuestion, BlueprintSectionInput, PaperStatus, QuestionDifficulty, QuestionPaperDetail, QuestionPaperListItem, QuestionPaperTemplate, QuestionStatus, QuestionType } from "../types/question-bank";
export type { BankQuestion, BlueprintSectionInput, PaperStatus, PaperSource, PaperApproval, PaperItem, PaperSection, QuestionDifficulty, QuestionPaperDetail, QuestionPaperListItem, QuestionPaperTemplate, QuestionStatus, QuestionType } from "../types/question-bank";

export const questionBankService = {
  async getQuestions(params?: {
    subject_id?: number;
    unit?: string;
    difficulty?: string;
    type?: string;
    status?: string;
    q?: string;
  }): Promise<{ questions: BankQuestion[] }> {
    const response = await apiClient.get<{ questions: BankQuestion[] }>("/question-bank", { params });
    return response.data;
  },

  async createQuestion(payload: {
    subject_id: number;
    unit?: string;
    difficulty: QuestionDifficulty;
    type: QuestionType;
    marks: number;
    question_text: string;
    model_answer: string;
    tags?: string;
    status?: QuestionStatus;
  }) {
    const response = await apiClient.post("/question-bank", payload);
    return response.data;
  },

  async updateQuestion(id: number, payload: Partial<BankQuestion> & { marks?: number }) {
    const response = await apiClient.patch(`/question-bank/${id}`, payload);
    return response.data;
  },

  async archiveQuestion(id: number) {
    const response = await apiClient.delete(`/question-bank/${id}`);
    return response.data;
  },

  async getPapers(params?: { subject_id?: number; status?: string }): Promise<{ papers: QuestionPaperListItem[] }> {
    const response = await apiClient.get<{ papers: QuestionPaperListItem[] }>("/question-bank/papers", { params });
    return response.data;
  },

  async createPaper(payload: {
    subject_id: number;
    code: string;
    instructions?: string;
    sections: Array<{ title: string; instruction?: string }>;
  }) {
    const response = await apiClient.post("/question-bank/papers", payload);
    return response.data;
  },

  async generatePaper(payload: {
    subject_id: number;
    code?: string;
    instructions?: string;
    sections: BlueprintSectionInput[];
  }) {
    const response = await apiClient.post("/question-bank/papers/generate", payload);
    return response.data;
  },

  async getPaper(id: number): Promise<QuestionPaperDetail> {
    const response = await apiClient.get<QuestionPaperDetail>(`/question-bank/papers/${id}`);
    return response.data;
  },

  async updatePaper(id: number, payload: Partial<{ code: string; instructions: string; status: PaperStatus }>) {
    const response = await apiClient.patch(`/question-bank/papers/${id}`, payload);
    return response.data;
  },

  async deletePaper(id: number) {
    const response = await apiClient.delete(`/question-bank/papers/${id}`);
    return response.data;
  },

  async addPaperSection(paperId: number, payload: { title: string; instruction?: string }) {
    const response = await apiClient.post(`/question-bank/papers/${paperId}/sections`, payload);
    return response.data;
  },

  async addPaperItem(paperId: number, payload: { section_id: number; question_id: number; marks_override?: number }) {
    const response = await apiClient.post(`/question-bank/papers/${paperId}/items`, payload);
    return response.data;
  },

  async removePaperItem(paperId: number, itemId: number) {
    const response = await apiClient.delete(`/question-bank/papers/${paperId}/items/${itemId}`);
    return response.data;
  },

  async getPrintPaper(id: number, withAnswers = false): Promise<{ paper: QuestionPaperDetail; with_answers: boolean }> {
    const response = await apiClient.get(`/question-bank/papers/${id}/print`, {
      params: withAnswers ? { with_answers: 1 } : undefined,
    });
    return response.data;
  },

  // ---------- Paper templates (Phase B) ----------
  async getTemplates(): Promise<{ templates: QuestionPaperTemplate[] }> {
    const response = await apiClient.get<{ templates: QuestionPaperTemplate[] }>("/question-paper-templates");
    return response.data;
  },

  async createTemplate(payload: Partial<QuestionPaperTemplate>) {
    const response = await apiClient.post("/question-paper-templates", payload);
    return response.data;
  },

  async updateTemplate(id: number, payload: Partial<QuestionPaperTemplate>) {
    const response = await apiClient.patch(`/question-paper-templates/${id}`, payload);
    return response.data;
  },

  async deactivateTemplate(id: number) {
    const response = await apiClient.delete(`/question-paper-templates/${id}`);
    return response.data;
  },

  // ---------- Paper approval workflow (Phase B) ----------
  async submitPaper(id: number) {
    const response = await apiClient.post(`/question-bank/papers/${id}/submit`);
    return response.data;
  },

  async checkPaper(id: number, remarks?: string) {
    const response = await apiClient.post(`/question-bank/papers/${id}/check`, { remarks });
    return response.data;
  },

  async approvePaper(id: number, remarks?: string) {
    const response = await apiClient.post(`/question-bank/papers/${id}/approve`, { remarks });
    return response.data;
  },

  async ratifyPaper(id: number, remarks?: string) {
    const response = await apiClient.post(`/question-bank/papers/${id}/ratify`, { remarks });
    return response.data;
  },

  async rejectPaper(id: number, remarks: string) {
    const response = await apiClient.post(`/question-bank/papers/${id}/reject`, { remarks });
    return response.data;
  },
};
