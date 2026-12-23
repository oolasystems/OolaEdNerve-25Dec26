import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { useServices } from "@/modules/students/hooks/use-services";
import { getApiErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query";
import { studentApi, type ServiceRequestInput } from "@/modules/students/services/student-service";

const REQUEST_TYPES: { value: ServiceRequestInput["request_type"]; label: string }[] = [
  { value: "grievance", label: "Grievance" },
  { value: "general", label: "General" },
  { value: "bonafide_certificate", label: "Bonafide certificate" },
  { value: "transcript", label: "Transcript" },
  { value: "fee_receipt_copy", label: "Fee receipt copy" },
  { value: "other_document", label: "Other document" },
];

export default function RequestsScreen() {
  const colors = useAppColors();
  const queryClient = useQueryClient();
  const [requestType, setRequestType] = useState<ServiceRequestInput["request_type"]>("general");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const { data, isLoading, isError, error, refetch, isRefetching } = useServices();

  const mutation = useMutation({
    mutationFn: studentApi.createServiceRequest,
    onSuccess: (data) => {
      setSubject("");
      setDescription("");
      setFormError("");
      setSuccessMessage(data.message);
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.services });
    },
  });

  const submit = () => {
    if (!subject.trim() || !description.trim()) {
      setFormError("Add a subject and a description before submitting.");
      return;
    }
    if (description.trim().length < 10) {
      setFormError("Please provide at least 10 characters describing your request.");
      return;
    }
    setFormError("");
    setSuccessMessage("");
    mutation.mutate({ request_type: requestType, subject: subject.trim(), description: description.trim() });
  };

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading service requests..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your service requests.")}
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

        <Section title="Your requests">
          {data.requests.length === 0 ? (
            <StudentEmpty
              icon="file-search"
              title="No service requests"
              message="Use the form below to request a certificate, transcript, fee receipt copy, or any other service."
            />
          ) : (
            data.requests.map((request) => (
              <Card key={request.id} style={{ marginTop: 8 }}>
                <DetailRow label="Request" value={request.request_number} />
                <DetailRow label="Type" value={request.request_type} />
                <DetailRow label="Subject" value={request.subject} />
                <DetailRow label="Description" value={request.description} />
                <DetailRow label="Status" value={<StatusBadge status={request.status} />} />
                <DetailRow label="Created" value={formatDate(request.created_at)} />
              </Card>
            ))
          )}
        </Section>

        <Section title="New request">
          <Card>
            <AppText style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 12 }}>
              Certificates and transcripts are issued by the institution. Requests are reviewed before the document is released.
            </AppText>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Request type
            </AppText>
            <View style={{ gap: 6, marginBottom: 12 }}>
              {REQUEST_TYPES.map((type) => {
                const selected = requestType === type.value;
                return (
                  <AppButton
                    key={type.value}
                    title={type.label}
                    onPress={() => setRequestType(type.value)}
                    style={{ backgroundColor: selected ? colors.primary : colors.accent }}
                    titleColor={selected ? colors.primaryForeground : colors.primary}
                  />
                );
              })}
            </View>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Subject
            </AppText>
            <AppInput
              value={subject}
              onChangeText={setSubject}
              placeholder="What do you need?"
              style={{ marginBottom: 10 }}
            />
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Description
            </AppText>
            <AppInput
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe your request (at least 10 characters)"
              style={{ minHeight: 72, textAlignVertical: "top", marginBottom: 10 }}
            />
            {formError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>{formError}</AppText>
            ) : null}
            {mutation.isError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>
                {getApiErrorMessage(mutation.error, "Unable to submit the request.")}
              </AppText>
            ) : null}
            <AppButton
              title={mutation.isPending ? "Submitting..." : "Submit request"}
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
      title="Service Requests"
      subtitle="Certificates, transcripts and institutional services"
      icon="file-search"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}