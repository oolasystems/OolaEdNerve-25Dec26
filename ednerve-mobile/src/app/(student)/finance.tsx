import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";
import { useRouter } from "expo-router";

import StudentPage from "@/modules/students/components/student-page";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import {
  Card,
  DetailRow,
  InfoBanner,
  ProgressBar,
  Section,
  StatusBadge,
  StudentEmpty,
  StudentError,
  StudentLoading,
  formatDateTime,
  formatMoney,
} from "@/modules/students/components/student-ui";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";
import { useAppColors } from "@/hooks/use-app-colors";

type RefundReasonCode =
  | "excess_payment"
  | "duplicate_payment"
  | "admission_withdrawal"
  | "course_or_fee_change"
  | "other";

type RefundForm = {
  paymentId: string;
  amount: string;
  reasonCode: RefundReasonCode;
  reason: string;
};

type AdjustmentForm = {
  revisedAmount: string;
  adjustmentType: "lump_sum_settlement" | "partial_waiver";
  reason: string;
};

const REFUND_REASONS: { value: RefundReasonCode; label: string }[] = [
  { value: "excess_payment", label: "Excess payment" },
  { value: "duplicate_payment", label: "Duplicate payment" },
  { value: "admission_withdrawal", label: "Admission withdrawal" },
  { value: "course_or_fee_change", label: "Course / fee change" },
  { value: "other", label: "Other" },
];

export default function FinanceScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [showAdjustmentForm, setShowAdjustmentForm] = useState(false);
  const [refundForm, setRefundForm] = useState<RefundForm>({
    paymentId: "",
    amount: "",
    reasonCode: "other",
    reason: "",
  });
  const [adjustmentForm, setAdjustmentForm] = useState<AdjustmentForm>({
    revisedAmount: "",
    adjustmentType: "lump_sum_settlement",
    reason: "",
  });
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.finance,
    queryFn: studentApi.getFinance,
  });

  const refundMutation = useMutation({
    mutationFn: studentApi.createRefundRequest,
    onSuccess: (data) => {
      setShowRefundForm(false);
      setSuccessMessage(data.message);
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.finance });
    },
  });

  const adjustmentMutation = useMutation({
    mutationFn: studentApi.createFeeAdjustmentRequest,
    onSuccess: (data) => {
      setShowAdjustmentForm(false);
      setSuccessMessage(data.message);
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.finance });
    },
  });

  const availableForPayment = (paymentId: number) => {
    if (!data) return 0;
    const payment = data.payments.find((item) => item.id === paymentId);
    if (!payment) return 0;
    const reserved = data.refunds
      .filter((refund) => refund.payment?.id === paymentId && ["pending_approval", "approved", "processed"].includes(refund.status))
      .reduce((sum, refund) => sum + Number(refund.amount || 0), 0);
    return Math.max(0, Number(payment.amount || 0) - reserved);
  };

  const selectedPayment = data?.payments.find((payment) => String(payment.id) === refundForm.paymentId);
  const refundableAmount = selectedPayment ? availableForPayment(selectedPayment.id) : 0;

  const submitRefund = () => {
    const paymentId = Number(refundForm.paymentId);
    const amount = Number(refundForm.amount);
    if (!paymentId || amount <= 0) {
      setFormError("Select a payment and enter a refund amount greater than zero.");
      return;
    }
    if (refundForm.reason.trim().length < 5) {
      setFormError("Please provide a short reason for the refund request.");
      return;
    }
    if (amount > refundableAmount + 0.001) {
      setFormError("The refund amount cannot exceed the refundable balance for this payment.");
      return;
    }
    setFormError("");
    refundMutation.mutate({
      fee_payment_id: paymentId,
      amount,
      reason_code: refundForm.reasonCode,
      reason: refundForm.reason.trim(),
    });
  };

  const submitAdjustment = () => {
    const revisedAmount = Number(adjustmentForm.revisedAmount);
    if (revisedAmount <= 0) {
      setFormError("Enter a revised payable amount greater than zero.");
      return;
    }
    if (adjustmentForm.reason.trim().length < 10) {
      setFormError("Please provide at least 10 characters explaining the adjustment.");
      return;
    }
    setFormError("");
    adjustmentMutation.mutate({
      revised_payable_amount: revisedAmount,
      adjustment_type: adjustmentForm.adjustmentType,
      reason: adjustmentForm.reason.trim(),
    });
  };

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading finance..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your finance information.")}
          onRetry={refetch}
        />
      );
    }

    return (
      <>
        {successMessage ? (
          <InfoBanner title="Request submitted" tone="success">
            {successMessage}
          </InfoBanner>
        ) : null}

        <Section title="Fee summary">
          <Card>
            <DetailRow label="Total assessed" value={formatMoney(data.summary.total_due)} />
            <DetailRow label="Total paid" value={formatMoney(data.summary.total_paid)} />
            <DetailRow label="Balance due" value={formatMoney(data.summary.balance)} />
            <ProgressBar value={data.summary.total_due > 0 ? (Number(data.summary.total_paid) / Number(data.summary.total_due)) * 100 : 100} />
          </Card>
        </Section>

        <Section title="Outstanding dues">
          {data.outstanding_dues.length === 0 ? (
            <StudentEmpty
              icon="check"
              title="No outstanding dues"
              message="All assessed fees for your account are fully paid or waived."
            />
          ) : (
            data.outstanding_dues.map((due) => (
              <Card key={due.id} style={{ marginTop: 8 }}>
                <DetailRow label="Fee head" value={due.fee_head?.name ?? "Fee"} />
                <DetailRow label="Session" value={due.academic_session?.name ?? "—"} />
                <DetailRow label="Due date" value={formatDateTime(due.due_date)} />
                <DetailRow label="Assessed" value={formatMoney(due.amount)} />
                <DetailRow label="Paid" value={formatMoney(due.paid_amount)} />
                <DetailRow label="Balance" value={formatMoney(Number(due.outstanding_balance ?? Math.max(0, Number(due.amount) - Number(due.paid_amount))))} />
                <DetailRow label="Status" value={<StatusBadge status={due.status} />} />
                <AppButton
                  title="Pay now"
                  variant="small"
                  onPress={() => (router.push as (path: string) => void)(`/student/payments/${due.id}`)}
                  style={{ marginTop: 8, alignSelf: "flex-start" }}
                />
              </Card>
            ))
          )}
        </Section>

        <Section title="Payments and receipts">
          {data.payments.length === 0 ? (
            <StudentEmpty
              icon="receipt"
              title="No payments yet"
              message="Payments you make will appear here with their receipt number and date."
            />
          ) : (
            data.payments.map((payment) => (
              <Card key={payment.id} style={{ marginTop: 8 }}>
                <DetailRow label="Receipt" value={payment.receipt_number} />
                <DetailRow label="Amount" value={formatMoney(payment.amount)} />
                <DetailRow label="Paid on" value={formatDateTime(payment.paid_at)} />
                <DetailRow label="Method" value={payment.method ?? "—"} />
                <DetailRow label="Status" value={<StatusBadge status={payment.status} />} />
              </Card>
            ))
          )}
        </Section>

        <Section title="Refund requests">
          {data.refunds.length === 0 ? (
            <StudentEmpty
              icon="refresh-cw"
              title="No refund requests"
              message="You can request a refund against a payment above."
            />
          ) : (
            data.refunds.map((refund) => (
              <Card key={refund.id} style={{ marginTop: 8 }}>
                <DetailRow label="Refund" value={refund.refund_number} />
                <DetailRow label="Amount" value={formatMoney(refund.amount)} />
                <DetailRow label="Status" value={<StatusBadge status={refund.status} />} />
                <DetailRow label="Reason" value={refund.reason} />
                <DetailRow label="Payment" value={refund.payment?.receipt_number ?? "—"} />
                <DetailRow label="Submitted" value={formatDateTime(refund.created_at)} />
              </Card>
            ))
          )}
        </Section>

        <Section title="Fee adjustment requests">
          {data.adjustment_requests.length === 0 ? (
            <StudentEmpty
              icon="calculator"
              title="No adjustment requests"
              message="You can request a fee adjustment or lump-sum settlement for review."
            />
          ) : (
            data.adjustment_requests.map((request) => (
              <Card key={request.id} style={{ marginTop: 8 }}>
                <DetailRow label="Type" value={request.adjustment_type} />
                <DetailRow label="Revised payable" value={formatMoney(request.revised_payable_amount)} />
                <DetailRow label="Adjustment" value={formatMoney(request.adjusted_amount)} />
                <DetailRow label="Status" value={<StatusBadge status={request.status} />} />
                <DetailRow label="Reference" value={request.approval_reference ?? "—"} />
                <DetailRow label="Reason" value={request.reason} />
              </Card>
            ))
          )}
        </Section>

        <View style={{ marginTop: 20, gap: 10 }}>
          <AppButton
            title="Request a refund"
            icon="refresh-cw"
            onPress={() => {
              setFormError("");
              setShowRefundForm((value) => !value);
            }}
            disabled={data.payments.length === 0}
          />
          <AppButton
            title="Request a fee adjustment"
            icon="calculator"
            onPress={() => {
              setFormError("");
              setShowAdjustmentForm((value) => !value);
            }}
          />
        </View>

        {showRefundForm ? (
          <Card style={{ marginTop: 14 }}>
            <AppText style={{ color: colors.primaryForeground, fontSize: 16, fontWeight: "800", marginBottom: 10 }}>
              Refund request
            </AppText>
            <AppText style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 12 }}>
              Select a payment and request the refundable amount. Requests are reviewed by the Finance Office.
            </AppText>
            <AppText style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>Payment</AppText>
            <View style={{ marginBottom: 10 }}>
              {data.payments.map((payment) => (
                <AppButton
                  key={payment.id}
                  title={`${payment.receipt_number} · ${formatMoney(payment.amount)}`}
                  onPress={() =>
                    setRefundForm((form) => ({
                      ...form,
                      paymentId: String(payment.id),
                      amount: form.amount || String(availableForPayment(payment.id)),
                    }))
                  }
                  disabled={refundForm.paymentId === String(payment.id)}
                  style={{
                    marginBottom: 6,
                    backgroundColor: refundForm.paymentId === String(payment.id) ? colors.primary : colors.accent,
                  }}
                  titleColor={
                    refundForm.paymentId === String(payment.id)
                      ? colors.primaryForeground
                      : colors.primary
                  }
                />
              ))}
            </View>
            {selectedPayment ? (
              <AppText style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 8 }}>
                Refundable for this payment: {formatMoney(refundableAmount)}
              </AppText>
            ) : null}
            <AppText style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>Refund amount (INR)</AppText>
            <AppInput
              keyboardType="decimal-pad"
              value={refundForm.amount}
              onChangeText={(value) => setRefundForm((form) => ({ ...form, amount: value }))}
              placeholder="0.00"
              style={{ marginBottom: 10 }}
            />
            <AppText style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>Reason</AppText>
            <View style={{ marginBottom: 10, gap: 6 }}>
              {REFUND_REASONS.map((reason) => (
                <AppButton
                  key={reason.value}
                  title={reason.label}
                  onPress={() => setRefundForm((form) => ({ ...form, reasonCode: reason.value }))}
                  disabled={refundForm.reasonCode === reason.value}
                  style={{
                    minHeight: 40,
                    backgroundColor:
                      refundForm.reasonCode === reason.value ? colors.primary : colors.accent,
                  }}
                  titleColor={
                    refundForm.reasonCode === reason.value
                      ? colors.primaryForeground
                      : colors.primary
                  }
                />
              ))}
            </View>
            <AppText style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>Details</AppText>
            <AppInput
              multiline
              numberOfLines={3}
              value={refundForm.reason}
              onChangeText={(value) => setRefundForm((form) => ({ ...form, reason: value }))}
              placeholder="Explain why you are requesting this refund"
              style={{ minHeight: 72, textAlignVertical: "top", marginBottom: 10 }}
            />
            {formError ? <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>{formError}</AppText> : null}
            {refundMutation.isError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>
                {getApiErrorMessage(refundMutation.error, "Unable to submit the refund request.")}
              </AppText>
            ) : null}
            <AppButton
              title={refundMutation.isPending ? "Submitting..." : "Submit refund request"}
              loading={refundMutation.isPending}
              onPress={submitRefund}
            />
          </Card>
        ) : null}

        {showAdjustmentForm ? (
          <Card style={{ marginTop: 14 }}>
            <AppText style={{ color: colors.primaryForeground, fontSize: 16, fontWeight: "800", marginBottom: 10 }}>
              Fee adjustment request
            </AppText>
            <AppText style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 12 }}>
              Request a revised payable amount or lump-sum settlement. The institution will review the request.
            </AppText>
            <AppText style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>Request type</AppText>
            <View style={{ marginBottom: 10, gap: 6 }}>
              <AppButton
                title="Lump-sum settlement"
                onPress={() => setAdjustmentForm((form) => ({ ...form, adjustmentType: "lump_sum_settlement" }))}
                disabled={adjustmentForm.adjustmentType === "lump_sum_settlement"}
                style={{
                  minHeight: 40,
                  backgroundColor:
                    adjustmentForm.adjustmentType === "lump_sum_settlement"
                      ? colors.primary
                      : colors.accent,
                }}
                titleColor={
                  adjustmentForm.adjustmentType === "lump_sum_settlement"
                    ? colors.primaryForeground
                    : colors.primary
                }
              />
              <AppButton
                title="Partial waiver"
                onPress={() => setAdjustmentForm((form) => ({ ...form, adjustmentType: "partial_waiver" }))}
                disabled={adjustmentForm.adjustmentType === "partial_waiver"}
                style={{
                  minHeight: 40,
                  backgroundColor:
                    adjustmentForm.adjustmentType === "partial_waiver" ? colors.primary : colors.accent,
                }}
                titleColor={
                  adjustmentForm.adjustmentType === "partial_waiver"
                    ? colors.primaryForeground
                    : colors.primary
                }
              />
            </View>
            <AppText style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>Revised payable amount (INR)</AppText>
            <AppInput
              keyboardType="decimal-pad"
              value={adjustmentForm.revisedAmount}
              onChangeText={(value) => setAdjustmentForm((form) => ({ ...form, revisedAmount: value }))}
              placeholder="0.00"
              style={{ marginBottom: 10 }}
            />
            <AppText style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>Reason</AppText>
            <AppInput
              multiline
              numberOfLines={3}
              value={adjustmentForm.reason}
              onChangeText={(value) => setAdjustmentForm((form) => ({ ...form, reason: value }))}
              placeholder="Explain the adjustment request (at least 10 characters)"
              style={{ minHeight: 72, textAlignVertical: "top", marginBottom: 10 }}
            />
            {formError ? <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>{formError}</AppText> : null}
            {adjustmentMutation.isError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>
                {getApiErrorMessage(adjustmentMutation.error, "Unable to submit the fee adjustment request.")}
              </AppText>
            ) : null}
            <AppButton
              title={adjustmentMutation.isPending ? "Submitting..." : "Submit adjustment request"}
              loading={adjustmentMutation.isPending}
              onPress={submitAdjustment}
            />
          </Card>
        ) : null}
      </>
    );
  })();

  return (
    <StudentPage
      title="Finance"
      subtitle="Fees, payments, refunds and adjustment requests"
      icon="indian-rupee"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}