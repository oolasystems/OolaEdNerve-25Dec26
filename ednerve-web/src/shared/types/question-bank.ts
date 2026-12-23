export type QuestionDifficulty = "easy" | "medium" | "hard";
export type QuestionType = "mcq" | "short" | "long" | "numerical";
export type QuestionStatus = "draft" | "active" | "archived";
export type PaperStatus = "draft" | "prepared" | "checked" | "approved" | "ratified" | "final" | "retired";
export type PaperSource = "manual" | "blueprint";

export interface BankQuestion {
  id: number;
  subject_id: number;
  subject?: { id: number; code: string; name: string } | null;
  unit: string | null;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  marks: number;
  question_text: string;
  model_answer: string;
  tags: string | null;
  status: QuestionStatus;
  created_at: string;
}

export interface PaperSection {
  id: number;
  title: string;
  instruction: string | null;
  position: number;
  items: PaperItem[];
}

export interface PaperItem {
  id: number;
  position: number;
  marks: number;
  question_id: number;
  type: QuestionType | null;
  difficulty: QuestionDifficulty | null;
  unit: string | null;
  question_text: string | null;
  model_answer: string | null;
}

export interface PaperApproval {
  stage: "prepared" | "checked" | "approved" | "ratified";
  decision: "approved" | "rejected";
  actor_id: number;
  remarks: string | null;
  created_at: string;
}

export interface QuestionPaperDetail {
  id: number;
  code: string;
  status: PaperStatus;
  is_confidential: boolean;
  source: PaperSource;
  instructions: string | null;
  total_marks: number;
  template_id: number | null;
  numbering_scheme: string | null;
  prepared_by: number | null;
  prepared_at: string | null;
  checked_by: number | null;
  checked_at: string | null;
  approved_by: number | null;
  approved_at: string | null;
  ratified_by: number | null;
  ratified_at: string | null;
  approvals: PaperApproval[];
  subject?: { id: number; code: string; name: string } | null;
  sections: PaperSection[];
}

export interface QuestionPaperTemplate {
  id: number;
  institution_id: number;
  name: string;
  assessment_kind: "exam" | "unit_test" | "mid" | "sessional";
  total_marks: string | number;
  pattern: Array<{ title: string; position: number; instruction?: string | null; items: number; marks: number }> | null;
  instructions_md: string | null;
  status: "active" | "inactive";
  created_at?: string;
  updated_at?: string;
}

export interface QuestionPaperListItem {
  id: number;
  code: string;
  status: PaperStatus;
  is_confidential: boolean;
  source: PaperSource;
  instructions: string | null;
  total_marks: string;
  items_count: number;
  subject?: { id: number; code: string; name: string } | null;
  created_at: string;
}

export interface BlueprintSectionInput {
  title: string;
  count: number;
  marks: number;
  difficulty?: QuestionDifficulty;
}