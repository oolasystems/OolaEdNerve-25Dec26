import { Wallet, Receipt, Check, CheckCheck } from "lucide-react";
import { Fragment, useState, useMemo, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { financeService } from "../../../shared/services/finance-service";
import type { StudentLedgerSummary } from "../../../shared/types/finance";
import { useAuth } from "../../../contexts/AuthContext";
import {
  isInstitutionAdmin,
  hasInstitutionRole,
} from "../../../shared/lib/rbac";
import { getApiErrorMessage } from "../../../shared/lib/api-error";

import { studentService } from "../../../shared/services/student-service";

import { Badge, Button, Modal, FormField, Input, SearchInput, Select } from "../../../shared/ui";
import { Search } from "lucide-react";

const FinanceStudentLedgerPage = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const canManage =
    isInstitutionAdmin(user) || hasInstitutionRole(user, "admissions_officer");

  const [searchInput, setSearchInput] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [expandedAuditId, setExpandedAuditId] = useState<number | null>(null);

  // Batch payment selection state
  const [selectedDueIds, setSelectedDueIds] = useState<Set<number>>(new Set());
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchPaymentForm, setBatchPaymentForm] = useState({
    payment_method: "cash" as
      | "cash"
      | "cheque"
      | "demand_draft"
      | "upi"
      | "card"
      | "bank_transfer"
      | "other",
    reference: "",
    paid_at: new Date().toISOString().slice(0, 10),
    remarks: "",
  });
  const [batchError, setBatchError] = useState("");
  const [batchPaying, setBatchPaying] = useState(false);

  const studentsQuery = useQuery({
    queryKey: ["finance", "students", searchInput],
    queryFn: () =>
      studentService.getStudents({ q: searchInput || undefined, per_page: 50 }),
  });

  const student = studentsQuery.data?.data.find((s) => s.id === selectedId);

  const ledgerQuery = useQuery<StudentLedgerSummary>({
    queryKey: ["finance", "ledger", selectedId],
    queryFn: () => financeService.getStudentLedger(selectedId!),
    enabled: selectedId !== null,
  });

  const ledger = ledgerQuery.data;

  const adjustmentsQuery = useQuery({
    queryKey: ["admissions", "fee-adjustments", selectedId],
    queryFn: () =>
      financeService.getAdmissionFeeAdjustments({
        q: student?.application_number ?? undefined,
        per_page: 20,
      }),
    enabled: selectedId !== null && !!student?.application_number && canManage,
  });

  const adjustmentAuditQuery = useQuery({
    queryKey: ["admissions", "fee-adjustment-audit", expandedAuditId],
    queryFn: () =>
      financeService.getAdmissionFeeAdjustmentAudit(expandedAuditId!),
    enabled: expandedAuditId !== null && canManage,
  });

  const eligibleDues = useMemo(
    () =>
      (ledger?.outstanding_dues ?? []).filter(
        (d) =>
          Number(
            d.outstanding_balance ?? Number(d.amount) - Number(d.paid_amount),
          ) > 0,
      ),
    [ledger?.outstanding_dues],
  );

  const selectedDues = useMemo(
    () => eligibleDues.filter((d) => selectedDueIds.has(d.id)),
    [eligibleDues, selectedDueIds],
  );

  const selectedAmount = useMemo(
    () =>
      selectedDues.reduce(
        (sum, d) =>
          sum +
          Number(
            d.outstanding_balance ?? Number(d.amount) - Number(d.paid_amount),
          ),
        0,
      ),
    [selectedDues],
  );

  const isAllSelected =
    eligibleDues.length > 0 && selectedDues.length === eligibleDues.length;

  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate =
        selectedDues.length > 0 && !isAllSelected;
    }
  }, [selectedDues.length, isAllSelected]);

  const toggleDueSelection = (dueId: number, checked: boolean) => {
    setSelectedDueIds((current) => {
      const next = new Set(current);
      if (checked) next.add(dueId);
      else next.delete(dueId);
      return next;
    });
  };

  const toggleAllSelection = () => {
    if (isAllSelected) {
      setSelectedDueIds(new Set());
    } else {
      setSelectedDueIds(new Set(eligibleDues.map((d) => d.id)));
    }
  };

  const clearSelection = () => setSelectedDueIds(new Set());

  const [payOpen, setPayOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    payment_method: "cash" as
      | "cash"
      | "cheque"
      | "demand_draft"
      | "upi"
      | "card"
      | "bank_transfer"
      | "other",
    reference: "",
    paid_at: new Date().toISOString().slice(0, 10),
    remarks: "",
  });
  const [payError, setPayError] = useState("");
  const [paying, setPaying] = useState(false);

  const recordPayment = async () => {
    if (!ledger?.summary) return;
    setPayError("");

    const amount = Number(paymentForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPayError("Amount must be a positive number.");
      return;
    }
    setPaying(true);
    try {
      await financeService.recordPayment(selectedId!, {
        amount,
        payment_method: paymentForm.payment_method,
        reference: paymentForm.reference.trim() || undefined,
        paid_at: paymentForm.paid_at
          ? `${paymentForm.paid_at}T00:00:00`
          : undefined,
        remarks: paymentForm.remarks.trim() || undefined,
      });
      await qc.invalidateQueries({
        queryKey: ["finance", "ledger", selectedId],
      });
      clearSelection();
      toast.success("Payment recorded.");
      setPayOpen(false);
      setPaymentForm({
        amount: "",
        payment_method: "cash",
        reference: "",
        paid_at: new Date().toISOString().slice(0, 10),
        remarks: "",
      });
    } catch (error) {
      setPayError(getApiErrorMessage(error, "Unable to record payment."));
    } finally {
      setPaying(false);
    }
  };

  const recordBatchPayment = async () => {
    if (selectedDues.length === 0) return;
    setBatchError("");
    setBatchPaying(true);
    try {
      await financeService.recordBatchPayment(selectedId!, {
        due_ids: selectedDues.map((d) => d.id),
        payment_method: batchPaymentForm.payment_method,
        reference: batchPaymentForm.reference.trim() || undefined,
        paid_at: batchPaymentForm.paid_at
          ? `${batchPaymentForm.paid_at}T00:00:00`
          : undefined,
        remarks: batchPaymentForm.remarks.trim() || undefined,
      });
      await qc.invalidateQueries({
        queryKey: ["finance", "ledger", selectedId],
      });
      clearSelection();
      toast.success(`Batch payment recorded for ${selectedDues.length} dues.`);
      setBatchOpen(false);
      setBatchPaymentForm({
        payment_method: "cash",
        reference: "",
        paid_at: new Date().toISOString().slice(0, 10),
        remarks: "",
      });
    } catch (error) {
      setBatchError(
        getApiErrorMessage(error, "Unable to record batch payment."),
      );
    } finally {
      setBatchPaying(false);
    }
  };

  const approveFeeAdjustment = async (adjustmentId: number) => {
    try {
      await financeService.approveAdmissionFeeAdjustment(adjustmentId);
      await Promise.all([
        qc.invalidateQueries({
          queryKey: ["admissions", "fee-adjustments", selectedId],
        }),
        qc.invalidateQueries({ queryKey: ["finance", "ledger", selectedId] }),
      ]);
      toast.success("Fee adjustment approved and student dues updated.");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to approve fee adjustment."),
      );
    }
  };

  const rejectFeeAdjustment = async (adjustmentId: number) => {
    const rejection_reason = window.prompt(
      "Enter the reason for rejecting this fee adjustment request:",
    );
    if (!rejection_reason?.trim()) return;
    try {
      await financeService.rejectAdmissionFeeAdjustment(
        adjustmentId,
        rejection_reason.trim(),
      );
      await qc.invalidateQueries({
        queryKey: ["admissions", "fee-adjustments", selectedId],
      });
      toast.success("Fee adjustment request rejected.");
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to reject fee adjustment."),
      );
    }
  };

  return (
    <div className="finance-page">
      <div className="institution-directory-toolbar">
        <SearchInput
          icon={Search}
          placeholder="Search student by name, email or application number..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search students for ledger"
        />
      </div>

      {!student && (
        <div className="institution-directory-toolbar finance-student-picker">
          {(studentsQuery.data?.data ?? []).slice(0, 30).map((s) => (
            <Button
              key={s.id}
              type="button"
              onClick={() => setSelectedId(s.id)}
              className="finance-student-option"
            >
              <strong className="finance-student-option-name">
                {s.user?.name}
              </strong>
              <span className="institution-mono finance-student-option-meta">
                {s.application_number ?? "-"} - {s.programme?.code}
              </span>
            </Button>
          ))}
          {studentsQuery.isLoading && <p>Loading...</p>}
          {(studentsQuery.data?.data ?? []).length === 0 && (
            <p className="finance-muted">No students found.</p>
          )}
        </div>
      )}

      {student && (
        <>
          <Button
            type="button"
            className="btn btn-ghost finance-back-button"
            onClick={() => setSelectedId(null)}
          >
            Back to search
          </Button>
          <div className="institution-two-column finance-ledger-overview">
            <div>
              <div className="institution-admin-panel">
                <h3>Ledger summary</h3>
                {ledgerQuery.isLoading && <p>Loading ledger...</p>}
                {ledger && (
                  <div className="institution-admin-grid finance-summary-grid">
                    <div className="finance-summary-cell">
                      <span className="finance-summary-value">
                        ₹
                        {Number(ledger.summary.total_due).toLocaleString(
                          "en-IN",
                        )}
                      </span>
                      <span className="finance-summary-label">
                        Total assessed
                      </span>
                    </div>
                    <div className="finance-summary-cell">
                      <span className="finance-summary-value">
                        ₹
                        {Number(ledger.summary.total_paid).toLocaleString(
                          "en-IN",
                        )}
                      </span>
                      <span className="finance-summary-label">Total paid</span>
                    </div>
                    <div className="finance-summary-cell finance-summary-cell-balance">
                      <span className="finance-summary-value finance-summary-value-balance">
                        ₹
                        {Number(ledger.summary.balance).toLocaleString("en-IN")}
                      </span>
                      <span className="finance-summary-label">
                        Outstanding balance
                      </span>
                    </div>
                    <div className="finance-summary-cell">
                      <span className="finance-summary-value">
                        {ledger.outstanding_dues.length}
                      </span>
                      <span className="finance-summary-label">Open dues</span>
                    </div>
                  </div>
                )}
              </div>

              {canManage && ledger && (
                <div className="finance-payment-action">
                  {Number(ledger.summary.balance) > 0 && (
                    <Button
                      className="workspace-action-button"
                      onClick={() => setPayOpen(true)}
                    >
                      <Receipt size={16} /> Record Offline Payment
                    </Button>
                  )}
                  {Number(ledger.summary.balance) > 0 &&
                    selectedDues.length > 0 && (
                      <Button
                        className="workspace-action-button finance-batch-button"
                        onClick={() => setBatchOpen(true)}
                        disabled={batchPaying}
                      >
                        <CheckCheck size={16} /> Pay Selected Dues (
                        {selectedDues.length})
                      </Button>
                    )}
                </div>
              )}
            </div>

            <div>
              <div className="institution-admin-panel">
                <h3>Student</h3>
                <strong>{student.user?.name}</strong>
                <div className="institution-mono finance-student-detail">
                  {student.user?.email}
                </div>
                <div className="institution-mono finance-student-detail">
                  Application: {student.application_number ?? "-"}
                </div>
                <div className="institution-mono finance-student-detail">
                  Programme: {student.programme?.code} -{" "}
                  {student.academic_session?.code ?? "-"}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {student && canManage && (
        <div className="institution-admin-panel finance-panel-spaced">
          <h3>Student fee adjustment requests</h3>
          {adjustmentsQuery.isLoading && (
            <p className="finance-muted">Loading fee adjustment requests...</p>
          )}
          {adjustmentsQuery.isError && (
            <p className="alert alert--error" role="alert">
              {getApiErrorMessage(
                adjustmentsQuery.error,
                "Unable to load fee adjustment requests. Check the user's admissions.payments.adjust permission and API response.",
              )}
            </p>
          )}
          {!adjustmentsQuery.isLoading &&
            !adjustmentsQuery.isError &&
            (adjustmentsQuery.data?.data ?? []).length === 0 && (
              <p className="finance-muted">
                No fee adjustment requests have been submitted for this student.
              </p>
            )}
          {(adjustmentsQuery.data?.data ?? []).length > 0 && (
            <div className="finance-table-wrap finance-adjustments-table-wrap">
              <table className="finance-table finance-adjustments-table">
                <thead>
                  <tr>
                    <th className="finance-table-heading">Reference</th>
                    <th className="finance-table-heading finance-amount-heading">
                      Original
                    </th>
                    <th className="finance-table-heading finance-amount-heading">
                      Adjustment
                    </th>
                    <th className="finance-table-heading finance-amount-heading">
                      Revised
                    </th>
                    <th className="finance-table-heading">Category</th>
                    <th className="finance-table-heading">Reason</th>
                    <th className="finance-table-heading">Status</th>
                    <th className="finance-table-heading">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(adjustmentsQuery.data?.data ?? []).map((adjustment) => (
                    <Fragment key={adjustment.id}>
                      <tr>
                        <td className="finance-table-cell institution-mono">
                          {adjustment.approval_reference ?? `#${adjustment.id}`}
                        </td>
                        <td className="finance-table-cell finance-amount-cell">
                          ₹
                          {Number(adjustment.original_amount).toLocaleString(
                            "en-IN",
                          )}
                        </td>
                        <td className="finance-table-cell finance-amount-cell">
                          ₹
                          {Number(adjustment.adjusted_amount).toLocaleString(
                            "en-IN",
                          )}
                        </td>
                        <td className="finance-table-cell finance-amount-cell">
                          ₹
                          {Number(
                            adjustment.revised_payable_amount,
                          ).toLocaleString("en-IN")}
                        </td>
                        <td className="finance-table-cell">
                          {adjustment.adjustment_type.replaceAll("_", " ")}
                        </td>
                        <td className="finance-table-cell">
                          {adjustment.reason}
                        </td>
                        <td className="finance-table-cell">
                          <Badge
                            tone={
                              adjustment.status === "approved"
                                ? "success"
                                : adjustment.status === "pending"
                                  ? "warning"
                                  : "info"
                            }
                          >
                            {adjustment.status}
                          </Badge>
                        </td>
                        <td className="finance-table-cell">
                          {adjustment.status === "pending" &&
                            adjustment.proposed_by !== user?.id && (
                              <div className="finance-adjustment-actions">
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    approveFeeAdjustment(adjustment.id)
                                  }
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    rejectFeeAdjustment(adjustment.id)
                                  }
                                >
                                  Reject
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    setExpandedAuditId(
                                      expandedAuditId === adjustment.id
                                        ? null
                                        : adjustment.id,
                                    )
                                  }
                                >
                                  {expandedAuditId === adjustment.id
                                    ? "Hide audit"
                                    : "Audit history"}
                                </Button>
                              </div>
                            )}
                          {adjustment.status === "pending" &&
                            adjustment.proposed_by === user?.id && (
                              <span className="finance-muted">
                                Awaiting another approver
                              </span>
                            )}
                        </td>
                      </tr>
                      {expandedAuditId === adjustment.id && (
                        <tr>
                          <td className="finance-table-cell" colSpan={8}>
                            {adjustmentAuditQuery.isLoading && (
                              <p className="finance-muted">
                                Loading audit history...
                              </p>
                            )}
                            {adjustmentAuditQuery.isError && (
                              <p className="alert alert--error" role="alert">
                                Unable to load adjustment audit history.
                              </p>
                            )}
                            {(adjustmentAuditQuery.data?.data ?? []).length ===
                              0 &&
                              !adjustmentAuditQuery.isLoading && (
                                <p className="finance-muted">
                                  No audit entries found.
                                </p>
                              )}
                            {(adjustmentAuditQuery.data?.data ?? []).map(
                              (entry) => (
                                <div
                                  key={entry.id}
                                  className="finance-audit-entry"
                                >
                                  <strong>
                                    {entry.event.replaceAll(".", " ")}
                                  </strong>
                                  <span>
                                    {entry.actor?.name ?? "System"} ·{" "}
                                    {new Date(entry.created_at).toLocaleString(
                                      "en-IN",
                                    )}
                                  </span>
                                  <span>
                                    {String(
                                      entry.new_values?.reason ??
                                        entry.new_values?.rejection_reason ??
                                        "",
                                    )}
                                  </span>
                                  <small className="institution-mono">
                                    Hash: {entry.entry_hash ?? "Not chained"}
                                  </small>
                                </div>
                              ),
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {student && ledger && (
        <div className="institution-admin-panel finance-panel-spaced">
          <h3>Outstanding dues</h3>
          {ledger.outstanding_dues.length === 0 ? (
            <p className="finance-muted">No outstanding dues.</p>
          ) : (
            <div className="finance-table-wrap">
              <table className="something-mono finance-table">
                <thead>
                  <tr>
                    <th className="finance-table-heading finance-select-heading">
                      <input
                        ref={selectAllCheckboxRef}
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={toggleAllSelection}
                        disabled={eligibleDues.length === 0}
                        aria-label="Select all eligible dues"
                      />
                    </th>
                    <th className="finance-table-heading">Fee</th>
                    <th className="finance-table-heading">Session</th>
                    <th className="finance-table-heading finance-amount-heading">
                      Outstanding balance
                    </th>
                    <th className="finance-table-heading">Due date</th>
                    <th className="finance-table-heading">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.outstanding_dues.map((d) => {
                    const session =
                      d.academic_session?.name ??
                      d.academic_session?.code ??
                      "-";
                    const isEligible =
                      d.status === "pending" || d.status === "partial";
                    const isSelected = selectedDueIds.has(d.id);
                    return (
                      <tr
                        key={d.id}
                        className={isSelected ? "finance-row-selected" : ""}
                      >
                        <td className="finance-table-cell finance-select-cell">
                          <Input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(event) =>
                              toggleDueSelection(d.id, event.target.checked)
                            }
                            disabled={!isEligible}
                            aria-label={`Select ${d.fee_head?.name ?? "fee"}`}
                          />
                        </td>
                        <td className="finance-table-cell">
                          <div className="institution-name-cell finance-fee-name">
                            <div className="institution-avatar finance-fee-avatar">
                              <Wallet size={14} />
                            </div>
                            <strong>
                              {d.fee_head?.name ?? String(d.fee_head_id)}
                            </strong>
                          </div>
                        </td>
                        <td className="finance-table-cell">{session}</td>
                        <td className="finance-table-cell finance-amount-cell">
                          ₹
                          {Number(
                            d.outstanding_balance ??
                              Number(d.amount) - Number(d.paid_amount),
                          ).toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="finance-table-cell">
                          {d.due_date?.slice(0, 10) ?? "-"}
                        </td>
                        <td className="finance-table-cell">
                          <Badge
                            tone={
                              d.status === "paid"
                                ? "success"
                                : d.status === "partial"
                                  ? "warning"
                                  : "info"
                            }
                          >
                            {d.status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {selectedDues.length > 0 && (
            <div className="finance-selection-summary">
              <Check size={14} /> {selectedDues.length} selected - ₹
              {selectedAmount.toLocaleString("en-IN")}
            </div>
          )}
        </div>
      )}

      {student && ledger && ledger.payments.length > 0 && (
        <div className="institution-admin-panel">
          <h3>Payments</h3>
          <div className="finance-table-wrap">
            <table className="finance-table">
              <thead>
                <tr>
                  <th className="finance-table-heading">Receipt #</th>
                  <th className="finance-table-heading finance-amount-heading">
                    Amount
                  </th>
                  <th className="finance-table-heading">Method</th>
                  <th className="finance-table-heading">Date</th>
                </tr>
              </thead>
              <tbody>
                {ledger.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="finance-table-cell">
                      <span className="institution-mono">
                        {p.receipt_number}
                      </span>
                    </td>
                    <td className="finance-table-cell finance-amount-cell">
                      ₹{Number(p.amount).toLocaleString("en-IN")}
                    </td>
                    <td className="finance-table-cell">{p.payment_method}</td>
                    <td className="finance-table-cell">
                      {String(p.paid_at).slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {student && ledger && (ledger.refunds?.length ?? 0) > 0 && (
        <div className="institution-admin-panel">
          <h3>Refund history</h3>
          <div className="finance-table-wrap">
            <table className="finance-table">
              <thead>
                <tr>
                  <th className="finance-table-heading">Refund #</th>
                  <th className="finance-table-heading">Receipt #</th>
                  <th className="finance-table-heading finance-amount-heading">
                    Amount
                  </th>
                  <th className="finance-table-heading">Reason</th>
                  <th className="finance-table-heading">Status</th>
                  <th className="finance-table-heading">Processed</th>
                </tr>
              </thead>
              <tbody>
                {ledger.refunds?.map((refund) => (
                  <tr key={refund.id}>
                    <td className="finance-table-cell">
                      <span className="institution-mono">
                        {refund.refund_number}
                      </span>
                    </td>
                    <td className="finance-table-cell">
                      {ledger.payments.find(
                        (payment) => payment.id === refund.fee_payment_id,
                      )?.receipt_number ?? `#${refund.fee_payment_id}`}
                    </td>
                    <td className="finance-table-cell finance-amount-cell">
                      ₹
                      {Number(refund.amount).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="finance-table-cell">{refund.reason}</td>
                    <td className="finance-table-cell">
                      <Badge
                        tone={
                          refund.status === "processed"
                            ? "success"
                            : refund.status === "rejected"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {refund.status.replaceAll("_", " ")}
                      </Badge>
                    </td>
                    <td className="finance-table-cell">
                      {refund.processed_at
                        ? String(refund.processed_at).slice(0, 10)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={payOpen}
        title="Record Offline Payment"
        onClose={() => setPayOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayOpen(false)}>
              Cancel
            </Button>
            <Button onClick={recordPayment} disabled={paying}>
              {paying ? "Recording..." : "Record Offline Payment"}
            </Button>
          </>
        }
      >
        {payError && (
          <div className="institution-form-alert" role="alert">
            {payError}
          </div>
        )}
        <div className="institution-form-grid">
          <FormField label="Amount (₹)" htmlFor="pay-amount" required>
            <Input
              id="pay-amount"
              type="number"
              step="0.01"
              autoFocus
              value={paymentForm.amount}
              onChange={(e) =>
                setPaymentForm((c) => ({ ...c, amount: e.target.value }))
              }
              placeholder="5000"
            />
          </FormField>
          <FormField label="Method" htmlFor="pay-method">
            <Select
              id="pay-method"
              className="filter-select"
              value={paymentForm.payment_method}
              onChange={(e) =>
                setPaymentForm((c) => ({
                  ...c,
                  payment_method: e.target
                    .value as typeof paymentForm.payment_method,
                }))
              }
            >
              <option value="cash">Cash</option>
              <option value="cheque">Cheque</option>
              <option value="demand_draft">Demand Draft</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="other">Other</option>
            </Select>
          </FormField>
        </div>
        <FormField label="Reference / UTR / Cheque No." htmlFor="pay-ref">
          <Input
            id="pay-ref"
            value={paymentForm.reference}
            onChange={(e) =>
              setPaymentForm((c) => ({ ...c, reference: e.target.value }))
            }
            placeholder="UTR1234567890"
          />
        </FormField>
        <FormField label="Remarks" htmlFor="pay-remarks">
          <Input
            id="pay-remarks"
            value={paymentForm.remarks}
            onChange={(e) =>
              setPaymentForm((c) => ({ ...c, remarks: e.target.value }))
            }
            placeholder="Optional"
          />
        </FormField>
      </Modal>

      <Modal
        open={batchOpen}
        title="Pay Selected Dues"
        onClose={() => setBatchOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBatchOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={recordBatchPayment}
              disabled={batchPaying || selectedDues.length === 0}
            >
              {batchPaying
                ? "Recording..."
                : `Pay ₹${selectedAmount.toLocaleString("en-IN")} (${selectedDues.length})`}
            </Button>
          </>
        }
      >
        {batchError && (
          <div className="institution-form-alert" role="alert">
            {batchError}
          </div>
        )}
        <div
          style={{
            fontSize: "0.875rem",
            color: "var(--text-secondary)",
            marginBottom: "8px",
          }}
        >
          {selectedDues.length} due(s) selected - Total: ₹
          {selectedAmount.toLocaleString("en-IN")}
        </div>
        <div className="institution-form-grid">
          <FormField label="Method" htmlFor="batch-pay-method">
            <Select
              id="batch-pay-method"
              className="filter-select"
              value={batchPaymentForm.payment_method}
              onChange={(e) =>
                setBatchPaymentForm((c) => ({
                  ...c,
                  payment_method: e.target
                    .value as typeof batchPaymentForm.payment_method,
                }))
              }
            >
              <option value="cash">Cash</option>
              <option value="cheque">Cheque</option>
              <option value="demand_draft">Demand Draft</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="other">Other</option>
            </Select>
          </FormField>
        </div>
        <FormField label="Reference / UTR / Cheque No." htmlFor="batch-pay-ref">
          <Input
            id="batch-pay-ref"
            value={batchPaymentForm.reference}
            onChange={(e) =>
              setBatchPaymentForm((c) => ({ ...c, reference: e.target.value }))
            }
            placeholder="UTR1234567890"
          />
        </FormField>
        <FormField label="Remarks" htmlFor="batch-pay-remarks">
          <Input
            id="batch-pay-remarks"
            value={batchPaymentForm.remarks}
            onChange={(e) =>
              setBatchPaymentForm((c) => ({ ...c, remarks: e.target.value }))
            }
            placeholder="Optional"
          />
        </FormField>
      </Modal>
    </div>
  );
};

export default FinanceStudentLedgerPage;
