import apiClient from "../../shared/lib/api-client";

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

export const financeService = {
  async getFeeHeads(): Promise<{ fee_heads: FeeHead[] }> {
    const response = await apiClient.get<{ fee_heads: FeeHead[] }>(
      "/finance/fee-heads"
    );
    return response.data;
  },

  async getStructures(params?: {
    programme_id?: number;
    academic_session_id?: number;
  }): Promise<{ structures: FeeStructure[] }> {
    const response = await apiClient.get<{ structures: FeeStructure[] }>(
      "/finance/structures",
      { params }
    );
    return response.data;
  },

  async createFeeStructure(payload: {
    programme_id?: number | null;
    academic_session_id?: number | null;
    fee_head_id: number;
    amount: number;
    frequency: "annual" | "semester" | "one_time";
    notes?: string;
  }) {
    const response = await apiClient.post("/finance/structures", payload);
    return response.data;
  },

  async createFeeHead(payload: {code:string;name:string;description?:string}) { return (await apiClient.post("/finance/fee-heads",payload)).data; },
  async updateFeeHead(id:number,payload: Partial<{code:string;name:string;description:string;status:string}>) { return (await apiClient.patch(`/finance/fee-heads/${id}`,payload)).data; },
  async updateFeeStructure(id:number,payload: Partial<{programme_id:number|null;academic_session_id:number|null;fee_head_id:number;amount:number;frequency:"annual"|"semester"|"one_time";notes:string;status:string}>) { return (await apiClient.patch(`/finance/structures/${id}`,payload)).data; },
  async deleteFeeStructure(id:number) { return (await apiClient.delete(`/finance/structures/${id}`)).data; },
  async getExamFees(): Promise<{configurations:ExamFeeConfiguration[]}> { return (await apiClient.get("/finance/exam-fees")).data; },
  async createExamFee(payload: Omit<Partial<ExamFeeConfiguration>, "amount"> & {fee_head_id:number;attempt_type:ExamFeeConfiguration["attempt_type"];amount:number}) { return (await apiClient.post("/finance/exam-fees",payload)).data; },
  async updateExamFee(id:number,payload:Partial<ExamFeeConfiguration>) { return (await apiClient.patch(`/finance/exam-fees/${id}`,payload)).data; },
  async getConcessionRules(): Promise<{rules:FeeConcessionRule[]}> { return (await apiClient.get("/finance/concession-rules")).data; },
  async createConcessionRule(payload: Omit<Partial<FeeConcessionRule>, "value" | "maximum_amount" | "fee_head_id" | "programme_id"> & {code:string;name:string;calculation_type:FeeConcessionRule["calculation_type"];value:number;maximum_amount?:number|null;fee_head_id?:number|null;programme_id?:number|null}) { return (await apiClient.post("/finance/concession-rules",payload)).data; },
  async updateConcessionRule(id:number,payload:Partial<FeeConcessionRule>) { return (await apiClient.patch(`/finance/concession-rules/${id}`,payload)).data; },

  async getAdmissionFeeAdjustments(params?: { q?: string; status?: string; per_page?: number }) {
    return (await apiClient.get<{ data: AdmissionFeeAdjustment[]; meta: { total: number } }>("/admissions/fee-adjustments", { params })).data;
  },

  async getAdmissionFeeAdjustmentAudit(id: number) {
    return (await apiClient.get<{ data: AdmissionFeeAdjustmentAuditEntry[] }>(`/admissions/fee-adjustments/${id}/audit`)).data;
  },

  async proposeAdmissionFeeAdjustment(payload: {
    student_profile_id: number;
    original_amount: number;
    adjusted_amount: number;
    revised_payable_amount: number;
    reason: string;
    adjustment_type: "lump_sum_settlement" | "partial_waiver" | "surcharge";
  }) {
    return (await apiClient.post<{ adjustment: AdmissionFeeAdjustment; message: string }>("/admissions/fee-adjustments", payload)).data;
  },

  async approveAdmissionFeeAdjustment(id: number) {
    return (await apiClient.post<{ adjustment: AdmissionFeeAdjustment; message: string }>(`/admissions/fee-adjustments/${id}/approve`, {})).data;
  },

  async rejectAdmissionFeeAdjustment(id: number, rejection_reason: string) {
    return (await apiClient.post<{ adjustment: AdmissionFeeAdjustment; message: string }>(`/admissions/fee-adjustments/${id}/reject`, { rejection_reason })).data;
  },

  async getStudentLedger(profileId: number): Promise<StudentLedgerSummary> {
    const response = await apiClient.get<StudentLedgerSummary>(
      `/students/${profileId}/ledger`
    );
    return response.data;
  },

  async recordPayment(
    profileId: number,
    payload: {
      amount: number;
      payment_method:
        | "cash"
        | "cheque"
        | "demand_draft"
        | "upi"
        | "card"
        | "bank_transfer"
        | "other";
      reference?: string;
      paid_at?: string;
      remarks?: string;
    }
  ) {
    const response = await apiClient.post(
      `/students/${profileId}/payments`,
      payload
    );
    return response.data;
  },

  async recordBatchPayment(
    profileId: number,
    payload: {
      due_ids: number[];
      payment_method: string;
      reference?: string;
      paid_at?: string;
      remarks?: string;
    }
  ) {
    const response = await apiClient.post(
      `/students/${profileId}/payments/batch`,
      payload
    );
    return response.data;
  },

  async getRefunds(params?: { status?: string; per_page?: number; page?: number }) {
    return (await apiClient.get("/finance/refunds", { params })).data;
  },
  async approveRefund(refundId: number) {
    return (await apiClient.post(`/finance/refunds/${refundId}/approve`, {})).data;
  },
  async rejectRefund(refundId: number, rejection_reason: string) {
    return (await apiClient.post(`/finance/refunds/${refundId}/reject`, { rejection_reason })).data;
  },
  async processRefund(refundId: number, payload: { refund_method: string; transaction_reference?: string }) {
    return (await apiClient.post(`/finance/refunds/${refundId}/process`, payload)).data;
  },

  async getReceipts(params?: { per_page?: number; page?: number }) {
    const response = await apiClient.get("/receipts", { params });
    return response.data;
  },
};


export type FinanceAccountType = "asset" | "liability" | "equity" | "income" | "expense";
export interface FinanceAccount {
  id: number; parent_id: number | null; code: string; name: string;
  account_type: FinanceAccountType; normal_balance: "debit" | "credit";
  is_control_account: boolean; status: "active" | "inactive";
}
export interface FinancialPeriod {
  id: number; name: string; starts_on: string; ends_on: string;
  status: "open" | "closed"; closed_at?: string | null;
}
export interface JournalLine {
  id?: number; finance_account_id: number; line_number?: number;
  description?: string | null; debit: string | number; credit: string | number;
  account?: Pick<FinanceAccount, "id" | "code" | "name" | "account_type">;
}
export interface JournalEntry {
  id: number; entry_number: string; entry_date: string; description: string;
  status: "draft" | "posted"; financial_period_id: number;
  period?: Pick<FinancialPeriod, "id" | "name">; lines: JournalLine[];
}
export interface FinanceBudget {
  id: number; code: string; name: string; status: "draft" | "submitted" | "approved";
  financial_period_id: number; period?: Pick<FinancialPeriod, "id" | "name">;
  lines: Array<{ id: number; finance_account_id: number; allocated_amount: string; notes?: string | null; account?: FinanceAccount }>;
  prepared_by: number; approved_by?: number | null;
}

export const financeAccountingService = {
  async getAccounts() { return (await apiClient.get<{accounts: FinanceAccount[]}>("/finance/accounts")).data; },
  async createAccount(payload: {code:string;name:string;account_type:FinanceAccountType}) { return (await apiClient.post("/finance/accounts", payload)).data; },
  async updateAccount(id:number,payload: Partial<Pick<FinanceAccount,"name"|"account_type"|"status">>) { return (await apiClient.patch(`/finance/accounts/${id}`,payload)).data; },
  async getPeriods() { return (await apiClient.get<{periods:FinancialPeriod[]}>("/finance/periods")).data; },
  async createPeriod(payload:{name:string;starts_on:string;ends_on:string}) { return (await apiClient.post("/finance/periods",payload)).data; },
  async closePeriod(id:number) { return (await apiClient.post(`/finance/periods/${id}/close`,{})).data; },
  async reopenPeriod(id:number) { return (await apiClient.post(`/finance/periods/${id}/reopen`,{})).data; },
  async getJournals(params?:{financial_period_id?:number;status?:string}) { return (await apiClient.get<{journal_entries:JournalEntry[]}>("/finance/journals",{params})).data; },
  async createJournal(payload:{financial_period_id:number;entry_date:string;description:string;lines:Array<{finance_account_id:number;description?:string;debit:number;credit:number}>}) { return (await apiClient.post("/finance/journals",payload)).data; },
  async postJournal(id:number) { return (await apiClient.post(`/finance/journals/${id}/post`,{})).data; },
  async reverseJournal(id:number, reason:string) { return (await apiClient.post(`/finance/journals/${id}/reverse`,{reason})).data; },
  async getTrialBalance(financial_period_id:number) { return (await apiClient.get("/finance/trial-balance",{params:{financial_period_id}})).data; },
  async getFinancialStatements(financial_period_id:number) { return (await apiClient.get("/finance/financial-statements",{params:{financial_period_id}})).data; },
  async getReconciliation() { return (await apiClient.get("/finance/reconciliation")).data; },
  async getBudgets(params?:{financial_period_id?:number}) { return (await apiClient.get<{budgets:FinanceBudget[]}>("/finance/budgets",{params})).data; },
  async createBudget(payload:{financial_period_id:number;code:string;name:string;notes?:string;lines:Array<{finance_account_id:number;allocated_amount:number;notes?:string}>}) { return (await apiClient.post("/finance/budgets",payload)).data; },
  async submitBudget(id:number) { return (await apiClient.post(`/finance/budgets/${id}/submit`,{})).data; },
  async approveBudget(id:number) { return (await apiClient.post(`/finance/budgets/${id}/approve`,{})).data; },
  async rejectBudget(id:number,rejection_reason:string) { return (await apiClient.post(`/finance/budgets/${id}/reject`,{rejection_reason})).data; },
  async reviseBudget(id:number,payload:{revision_reason:string;title?:string;lines:Array<{finance_account_id:number;allocated_amount:number;notes?:string}>}) { return (await apiClient.post(`/finance/budgets/${id}/revise`,payload)).data; },
  async getBudgetVariance(params?:{financial_period_id?:number}) { return (await apiClient.get("/finance/budgets/variance",{params})).data; },
};

export interface FinanceSupplier {
  id: number; code: string; name: string; gstin?: string | null;
  email?: string | null; phone?: string | null; address?: string | null; status?: string;
}
export interface FinanceInventoryItem {
  id: number; sku: string; name: string; unit: string; reorder_level?: string | number;
  default_rate?: string | number; gst_rate?: string | number; hsn_sac?: string | null; status?: string;
}
export interface FinanceWarehouse { id: number; code: string; name: string; location?: string | null; }
export interface FinancePurchaseOrder { id: number; order_number?: string; supplier_id: number; status: string; [key: string]: unknown; }
export interface FinanceStockRow { id?: number; item_id: number; warehouse_id: number; quantity: string | number; [key: string]: unknown; }
export interface FinanceGstDocument { id: number; document_number: string; document_type: string; document_date: string; [key: string]: unknown; }

export const financeOperationsService = {
  async suppliers() { return (await apiClient.get<{ suppliers: FinanceSupplier[] }>("/finance/procurement/suppliers")).data; },
  async createSupplier(payload: { code: string; name: string; gstin?: string | null; email?: string | null; phone?: string | null; address?: string | null }) { return (await apiClient.post("/finance/procurement/suppliers", payload)).data; },
  async items() { return (await apiClient.get<{ items: FinanceInventoryItem[] }>("/finance/inventory/items")).data; },
  async createItem(payload: { sku: string; name: string; unit: string; reorder_level?: number; default_rate?: number; gst_rate?: number; hsn_sac?: string | null }) { return (await apiClient.post("/finance/inventory/items", payload)).data; },
  async warehouses() { return (await apiClient.get<{ warehouses: FinanceWarehouse[] }>("/finance/inventory/warehouses")).data; },
  async createWarehouse(payload: { code: string; name: string; location?: string | null }) { return (await apiClient.post("/finance/inventory/warehouses", payload)).data; },
  async requisitions() { return (await apiClient.get<{ requisitions: Array<Record<string, unknown>> }>("/finance/procurement/requisitions")).data; },
  async createRequisition(payload: { purpose: string; department?: string | null; required_by?: string | null; lines: Array<{ item_id: number; quantity: number; estimated_rate: number }> }) { return (await apiClient.post("/finance/procurement/requisitions", payload)).data; },
  async approveRequisition(id: number) { return (await apiClient.post(`/finance/procurement/requisitions/${id}/approve`, {})).data; },
  async purchaseOrders() { return (await apiClient.get<{ purchase_orders: FinancePurchaseOrder[] }>("/finance/procurement/purchase-orders")).data; },
  async createPurchaseOrder(payload: { supplier_id: number; order_date: string; requisition_id?: number | null; lines: Array<{ item_id: number; quantity: number; unit_rate: number; gst_rate?: number }> }) { return (await apiClient.post("/finance/procurement/purchase-orders", payload)).data; },
  async approvePurchaseOrder(id: number) { return (await apiClient.post(`/finance/procurement/purchase-orders/${id}/approve`, {})).data; },
  async receiveGoods(id: number, payload: { warehouse_id: number; received_date: string; lines: Array<{ purchase_order_line_id: number; quantity_received: number }> }) { return (await apiClient.post(`/finance/procurement/purchase-orders/${id}/receive`, payload)).data; },
  async stock() { return (await apiClient.get<{ stock: FinanceStockRow[] }>("/finance/inventory/stock")).data; },
  async adjustStock(payload: { warehouse_id: number; item_id: number; quantity: number; reason: string }) { return (await apiClient.post("/finance/inventory/stock/adjustments", payload)).data; },
  async issueStock(payload: { warehouse_id: number; item_id: number; quantity: number; department?: string; reason: string }) { return (await apiClient.post("/finance/inventory/stock/issue", payload)).data; },
  async returnStock(payload: { warehouse_id: number; item_id: number; quantity: number; reason: string }) { return (await apiClient.post("/finance/inventory/stock/return", payload)).data; },
  async transferStock(payload: { from_warehouse_id: number; to_warehouse_id: number; item_id: number; quantity: number }) { return (await apiClient.post("/finance/inventory/stock/transfer", payload)).data; },
  async getReorderAlerts() { return (await apiClient.get("/finance/inventory/reorder-alerts")).data; },
  async gstDocuments(params?: { from?: string; to?: string; document_type?: string }) { return (await apiClient.get<{ documents: FinanceGstDocument[] }>("/finance/gst/documents", { params })).data; },
  async createGstDocument(payload: { document_number: string; document_type: "purchase" | "sales" | "credit_note" | "debit_note"; document_date: string; counterparty_name: string; counterparty_gstin?: string | null; place_of_supply?: string | null; taxable_value: number; cgst?: number; sgst?: number; igst?: number }) { return (await apiClient.post("/finance/gst/documents", payload)).data; },
  async gstSummary(params?: { from?: string; to?: string }) { return (await apiClient.get("/finance/gst/summary", { params })).data; },
  async gstReturns(params?: { from?: string; to?: string }) { return (await apiClient.get("/finance/gst/returns", { params })).data; },
};

