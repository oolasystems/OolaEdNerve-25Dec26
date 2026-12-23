
import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { queryKeys } from "@/lib/query";
import { studentApi } from "@/modules/students/services/student-service";
import type { FeeDue, FeePaymentOrder } from "@/modules/students/services/student-service";

export default function PaymentScreen() {
  const { token } = useApplicantAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();

  const id = Number(params.id);

  const { data: finance, isLoading, error } = useQuery({
    queryKey: queryKeys.student.finance,
    queryFn: studentApi.getFinance,
    enabled: Boolean(token),
  });

  const feeDue = finance?.outstanding_dues.find((d: FeeDue) => d.id === id);

  const createOrderMutation = useMutation({
    mutationFn: () =>
      studentApi.createPaymentOrder({
        fee_due_id: id,
        amount: feeDue ? Number(feeDue.outstanding_balance ?? feeDue.amount) : 0,
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.student.finance });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      studentApi.verifyPaymentOrder({
        payment_order_id: createOrderMutation.data?.id ?? 0,
        razorpay_payment_id: "pay_mock_" + Date.now(),
        razorpay_order_id: createOrderMutation.data?.razorpay_order_id ?? "order_mock",
        razorpay_signature: "sig_mock",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.student.finance });
    },
  });

  const order: FeePaymentOrder | undefined = createOrderMutation.data;

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Creating payment order…</AppText>
      </ScrollView>
    );
  }

  if (error || !feeDue) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="error">Payment not available.</AppText>
        <AppButton
          title="Back"
          onPress={() => (router.push as (path: string) => void)("/student/finance")}
          style={styles.backButton}
        />
      </ScrollView>
    );
  }

  const handlePay = () => {
    if (order) {
      verifyMutation.mutate();
    } else {
      createOrderMutation.mutate();
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          Pay Fee
        </AppText>
        <Pressable style={styles.backPressable} onPress={() => (router as any).pop()}>
          <AppText variant="tiny" style={styles.backText}>Back</AppText>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.detailRow}>
          <AppText variant="label" style={styles.detailLabel}>Fee head</AppText>
          <AppText variant="body" style={styles.detailValue}>
            {feeDue.fee_head?.name ?? "Fee"}
          </AppText>
        </View>
        <View style={styles.detailRow}>
          <AppText variant="label" style={styles.detailLabel}>Session</AppText>
          <AppText variant="body" style={styles.detailValue}>
            {feeDue.academic_session?.name ?? "—"}
          </AppText>
        </View>
        <View style={styles.detailRow}>
          <AppText variant="label" style={styles.detailLabel}>Due date</AppText>
          <AppText variant="body" style={styles.detailValue}>
            {feeDue.due_date ?? "—"}
          </AppText>
        </View>
        <View style={styles.detailRow}>
          <AppText variant="label" style={styles.detailLabel}>Amount payable</AppText>
          <AppText variant="bodyBold" style={styles.detailAmount}>
            ₹{Number(feeDue.outstanding_balance ?? feeDue.amount).toFixed(2)}
          </AppText>
        </View>

        {order && (
          <>
            <View style={styles.detailRow}>
              <AppText variant="label" style={styles.detailLabel}>Order ID</AppText>
              <AppText variant="body" style={styles.detailValue}>
                {order.razorpay_order_id ?? "—"}
              </AppText>
            </View>
            <View style={styles.detailRow}>
              <AppText variant="label" style={styles.detailLabel}>Status</AppText>
              <AppText variant="body" style={styles.detailValue}>
                {order.status}
              </AppText>
            </View>
          </>
        )}

        {!order && !createOrderMutation.isPending && (
          <AppButton
            title="Create payment order"
            onPress={handlePay}
            style={styles.createOrderButton}
          />
        )}

        {order && !verifyMutation.isPending && (
          <AppButton
            title="Pay now"
            onPress={handlePay}
            style={styles.payButton}
          />
        )}

        {createOrderMutation.isPending || verifyMutation.isPending ? (
          <AppText variant="muted" style={styles.processingText}>
            Processing payment…
          </AppText>
        ) : null}

        {createOrderMutation.isError ? (
          <AppText variant="error" style={styles.errorText}>
            Unable to create payment order. Please try again.
          </AppText>
        ) : null}

        {verifyMutation.isError ? (
          <AppText variant="error" style={styles.errorText}>
            Payment verification failed. Please contact the Finance Office.
          </AppText>
        ) : null}

        {verifyMutation.isSuccess && (
          <View style={styles.successContainer}>
            <IconSymbol name="check" size={32} color="#2e7d32" />
            <AppText variant="bodyBold" style={styles.successTitle}>
              Payment successful
            </AppText>
            <AppText variant="muted" style={styles.successText}>
              Your fee payment has been recorded.
            </AppText>
            <AppButton
              title="Back to Finance"
              variant="small"
              onPress={() => (router.push as (path: string) => void)("/student/finance")}
              style={styles.backToFinanceButton}
            />
          </View>
        )}
      </View>

      <View style={styles.navRow}>
        <AppButton
          title="Back to Finance"
          variant="small"
          onPress={() => (router.push as (path: string) => void)("/student/finance")}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    minHeight: "100%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
  },
  backPressable: {
    padding: 8,
  },
  backText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666666",
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "#666666",
  },
  detailValue: {
    fontSize: 13,
    color: "#1a1a1a",
  },
  detailAmount: {
    fontSize: 16,
    fontWeight: "800",
    color: "#2196f3",
  },
  createOrderButton: {
    marginTop: 16,
  },
  payButton: {
    marginTop: 16,
    backgroundColor: "#2196f3",
  },
  processingText: {
    fontSize: 13,
    color: "#666666",
    textAlign: "center",
    marginTop: 12,
  },
  errorText: {
    fontSize: 12,
    color: "#e53935",
    textAlign: "center",
    marginTop: 12,
  },
  successContainer: {
    alignItems: "center",
    paddingVertical: 24,
    backgroundColor: "#e8f5e9",
    borderRadius: 12,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 4,
  },
  successText: {
    fontSize: 13,
    color: "#2e7d32",
    marginBottom: 16,
  },
  backToFinanceButton: {
    marginTop: 8,
  },
  navRow: {
    marginTop: 16,
  },
  backButton: {
    marginTop: 16,
  },
});
