import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { View } from "react-native";

import StudentPage from "@/modules/students/components/student-page";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import {
  Card,
  DetailRow,
  InfoBanner,
  Section,
  StatusBadge,
  StudentEmpty,
  StudentError,
  StudentLoading,
  formatDate,
} from "@/modules/students/components/student-ui";
import { useAppColors } from "@/hooks/use-app-colors";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi, type LeaveApplicationInput } from "@/modules/students/services/student-service";

const LEAVE_TYPES: { value: LeaveApplicationInput["leave_type"]; label: string }[] = [
  { value: "medical", label: "Medical" },
  { value: "personal", label: "Personal" },
  { value: "family", label: "Family" },
  { value: "official", label: "Official" },
  { value: "other", label: "Other" },
];

export default function LeaveScreen() {
  const colors = useAppColors();
  const queryClient = useQueryClient();
  const [leaveType, setLeaveType] = useState<LeaveApplicationInput["leave_type"]>("medical");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: queryKeys.student.leave,
    queryFn: studentApi.getLeaveApplications,
  });

  const mutation = useMutation({
    mutationFn: studentApi.createLeaveApplication,
    onSuccess: (data) => {
      setSuccessMessage(data.message);
      setFormError("");
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.leave });
    },
  });

  const submit = () => {
    const from = dayjs(fromDate);
    const to = dayjs(toDate);
    if (!from.isValid() || !to.isValid()) {
      setFormError("Enter valid dates in YYYY-MM-DD format.");
      return;
    }
    if (from.isBefore(dayjs().startOf("day"))) {
      setFormError("Leave cannot start in the past.");
      return;
    }
    if (to.isBefore(from)) {
      setFormError("The end date must be on or after the start date.");
      return;
    }
    if (reason.trim().length < 10) {
      setFormError("Please provide at least 10 characters explaining the leave.");
      return;
    }
    setFormError("");
    setSuccessMessage("");
    mutation.mutate({ leave_type: leaveType, from_date: fromDate, to_date: toDate, reason: reason.trim() });
  };

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading leave applications..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your leave applications.")}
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

        <Section title="Leave history">
          {data.length === 0 ? (
            <StudentEmpty
              icon="calendar-off"
              title="No leave applications"
              message="Submit a leave request and track its review status here."
            />
          ) : (
            data.map((leave) => (
              <Card key={leave.id} style={{ marginTop: 8 }}>
                <DetailRow label="Request" value={leave.request_number} />
                <DetailRow label="Type" value={leave.leave_type} />
                <DetailRow
                  label="Dates"
                  value={`${formatDate(leave.from_date)} → ${formatDate(leave.to_date)}`}
                />
                <DetailRow label="Status" value={<StatusBadge status={leave.status} />} />
                <DetailRow label="Reason" value={leave.reason} />
                {leave.review_remarks ? (
                  <DetailRow label="Review remarks" value={leave.review_remarks} />
                ) : null}
              </Card>
            ))
          )}
        </Section>

        <Section title="Apply for leave">
          <Card>
            <AppText style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 12 }}>
              Submit a request for approved leave. Pending or approved requests that overlap may be rejected by the institution.
            </AppText>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Leave type
            </AppText>
            <View style={{ gap: 6, marginBottom: 12 }}>
              {LEAVE_TYPES.map((type) => {
                const selected = leaveType === type.value;
                return (
                  <AppButton
                    key={type.value}
                    title={type.label}
                    onPress={() => setLeaveType(type.value)}
                    style={{
                      backgroundColor: selected ? colors.primary : colors.accent,
                    }}
                    titleColor={selected ? colors.primaryForeground : colors.primary}
                  />
                );
              })}
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
                  From date
                </AppText>
                <AppInput
                  value={fromDate}
                  onChangeText={setFromDate}
                  placeholder="YYYY-MM-DD"
                  style={{ marginBottom: 10 }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
                  To date
                </AppText>
                <AppInput
                  value={toDate}
                  onChangeText={setToDate}
                  placeholder="YYYY-MM-DD"
                  style={{ marginBottom: 10 }}
                />
              </View>
            </View>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Reason
            </AppText>
            <AppInput
              multiline
              numberOfLines={3}
              value={reason}
              onChangeText={setReason}
              placeholder="Explain the leave (at least 10 characters)"
              style={{ minHeight: 72, textAlignVertical: "top", marginBottom: 10 }}
            />
            {formError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>{formError}</AppText>
            ) : null}
            {mutation.isError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>
                {getApiErrorMessage(mutation.error, "Unable to submit the leave request.")}
              </AppText>
            ) : null}
            <AppButton
              title={mutation.isPending ? "Submitting..." : "Submit leave request"}
              loading={mutation.isPending}
              onPress={submit}
            />
          </Card>
        </Section>
      </>
    );
  })();

  return (
    <StudentPage
      title="Apply for Leave"
      subtitle="Leave applications and review status"
      icon="calendar-days"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}