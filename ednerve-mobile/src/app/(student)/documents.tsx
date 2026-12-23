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

const DOCUMENT_TYPES: { value: ServiceRequestInput["request_type"]; label: string }[] = [
  { value: "bonafide_certificate", label: "Bonafide certificate" },
  { value: "transcript", label: "Transcript" },
  { value: "fee_receipt_copy", label: "Fee receipt copy" },
  { value: "other_document", label: "Other document" },
];

const DOCUMENT_REQUEST_TYPES = new Set([
  "bonafide_certificate",
  "transcript",
  "fee_receipt_copy",
  "other_document",
]);

export default function DocumentsScreen() {
  const colors = useAppColors();
  const queryClient = useQueryClient();
  const [requestType, setRequestType] = useState<ServiceRequestInput["request_type"]>("bonafide_certificate");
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
      setFormError("Please provide at least 10 characters describing the document you need.");
      return;
    }
    setFormError("");
    setSuccessMessage("");
    mutation.mutate({ request_type: requestType, subject: subject.trim(), description: description.trim() });
  };

  const content = (() => {
    if (isLoading) return <StudentLoading label="Loading your documents..." />;
    if (isError || !data) {
      return (
        <StudentError
          message={getApiErrorMessage(error, "Unable to load your document requests.")}
          onRetry={refetch}
        />
      );
    }

    const documents = data.requests.filter((request) => DOCUMENT_REQUEST_TYPES.has(request.request_type));

    return (
      <>
        <InfoBanner title="How documents work" tone="info">
          Certificates, transcripts and receipt copies are issued by the institution after review. The current student API does not expose a student-owned download endpoint for issued certificates, so this screen tracks requests and status. Please use the institution&apos;s official channel for the final file.
        </InfoBanner>

        {successMessage ? (
          <InfoBanner title="Request submitted" tone="success">
            {successMessage}
          </InfoBanner>
        ) : null}

        <Section title="Document requests">
          {documents.length === 0 ? (
            <StudentEmpty
              icon="file-badge"
              title="No document requests"
              message="Request a bonafide certificate, transcript or fee receipt copy using the form below."
            />
          ) : (
            documents.map((request) => (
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

        <Section title="Request a document">
          <Card>
            <AppText style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 12 }}>
              Choose the document you need. Include the purpose and any format or validity requirements in the description.
            </AppText>
            <AppText style={{ color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>
              Document type
            </AppText>
            <View style={{ gap: 6, marginBottom: 12 }}>
              {DOCUMENT_TYPES.map((type) => {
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
              placeholder="What document do you need?"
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
              placeholder="Purpose, format, validity or other requirements"
              style={{ minHeight: 72, textAlignVertical: "top", marginBottom: 10 }}
            />
            {formError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>{formError}</AppText>
            ) : null}
            {mutation.isError ? (
              <AppText style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>
                {getApiErrorMessage(mutation.error, "Unable to submit the document request.")}
              </AppText>
            ) : null}
            <AppButton
              title={mutation.isPending ? "Submitting..." : "Request document"}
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
      title="Documents"
      subtitle="Certificates, transcripts and document requests"
      icon="file-badge"
      refreshing={isRefetching}
      onRefresh={refetch}
    >
      {content}
    </StudentPage>
  );
}