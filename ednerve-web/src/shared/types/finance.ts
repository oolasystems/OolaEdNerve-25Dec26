export interface FeeHead {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  status: string;
}


export interface ExamFeeConfiguration {
  id: number; fee_head_id: number; programme_id: number | null; academic_session_id: number | null;
  exam_kind_id: number | null; attempt_type: "regular" | "backlog" | "supplementary" | "revaluation";
  amount: string; status: string; effective_from?: string | null; effective_until?: string | null; notes?: string | null;
  fee_head?: FeeHeadShort | null; programme?: {id:number;code:string;name:string}|null;
  academic_session?: {id:number;code:string;name:string}|null; exam_kind?: {id:number;code:string;label:string}|null;
}
export interface FeeConcessionRule {
  id:number; code:string; name:string; calculation_type:"percentage"|"fixed"; value:string;
  maximum_amount?:string|null; fee_head_id:number|null; programme_id:number|null; status:string; eligibility_notes?:string|null;
}

export interface FeeHeadShort {
  id: number;
  code: string;
  name: string;
}

export interface FeeStructure {
  id: number;
  programme_id: number | null;
  academic_session_id: number | null;
  fee_head_id: number;
  amount: string;
  frequency: "annual" | "semester" | "one_time";
  notes?: string | null;
  status: string;
  fee_head?: FeeHeadShort | null;
  academic_session?: { id: number; code: string; name?: string } | null;
  programme?: { id: number; code: string; name: string } | null;
}

export interface FeeDue {
  id: number;
  programme_id: number | null;
  academic_session_id: number | null;
  fee_head_id: number;
  amount: string;
  paid_amount: string;
  /** Remaining unpaid amount returned by the finance ledger API. */
  outstanding_balance?: string | number;
  due_date: string | null;
  status: "pending" | "partial" | "paid" | "waived";
  waived_reason?: string | null;
  fee_head?: FeeHeadShort | null;
  academic_session?: { id: number; code: string; name?: string } | null;
}

export interface FeePayment {
  id: number;
  student_profile_id: number;
  receipt_number: string | null;
  amount: string;
  payment_method: string;
  reference?: string | null;
  paid_at: string;
  received_by: number | null;
  remarks?: string | null;
  student_profile?: {
    user?: { id: number; name: string; email: string } | null;
  } | null;
}


export interface AdmissionFeeAdjustment {
  id: number;
  application_id: number;
  student_profile_id: number | null;
  original_amount: string;
  adjusted_amount: string;
  revised_payable_amount: string;
  reason: string;
  adjustment_type: "lump_sum_settlement" | "partial_waiver" | "surcharge" | "admission_fee" | "tuition_fee" | "other_fee";
  status: "pending" | "approved" | "rejected" | "reversed";
  proposed_by: number;
  approved_by?: number | null;
  approval_reference?: string | null;
  proposer?: { id: number; name: string; email: string } | null;
  approver?: { id: number; name: string; email: string } | null;
  created_at: string;
}

export interface AdmissionFeeAdjustmentAuditEntry {
  id: number;
  event: string;
  actor_user_id: number | null;
  actor?: { id: number; name: string; email: string } | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  request_id: string | null;
  prev_hash: string | null;
  entry_hash: string | null;
  created_at: string;
}

export interface StudentLedgerSummary {
  student: {
    id: number;
    application_number: string | null;
    user?: { id: number; name: string; email: string } | null;
    programme?: { id: number; code: string; name: string } | null;
    academic_session?: { id: number; code: string; name: string } | null;
  };
  summary: {
    total_due: number;
    total_paid: number;
    gross_paid?: number;
    total_refunded?: number;
    refunds_count?: number;
    balance: number;
    dues_count: number;
    payments_count: number;
  };
  dues: Array<
    FeeDue & {
      fee_head?: FeeHeadShort | null;
      academic_session?: { id: number; code: string } | null;
    }
  >;
  /** Positive-balance fee rows only; used by both outstanding-dues screens. */
  outstanding_dues: Array<
    FeeDue & {
      fee_head?: FeeHeadShort | null;
      academic_session?: { id: number; code: string; name?: string } | null;
    }
  >;
  payments: FeePayment[];
  refunds?: Array<{
    id: number; refund_number: string; fee_payment_id: number; amount: string; reason: string;
    status: "pending_approval" | "approved" | "rejected" | "processed";
    refund_method?: string | null; transaction_reference?: string | null; processed_at?: string | null;
  }>;
}