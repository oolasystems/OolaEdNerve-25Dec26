
import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";

import { AppButton } from "@/components/ui/app-button";
import { AppDialogHost } from "@/components/ui/app-dialog";
import { AppInput } from "@/components/ui/app-input";
import { AppText } from "@/components/ui/app-text";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useApplicantAuth } from "@/contexts/applicant-auth-context";
import { useAppColors } from "@/hooks/use-app-colors";
import { queryKeys } from "@/lib/query";
import { applicantService } from "@/services/applicant-service";

type FieldAnswer = string | number | boolean | null;

type FileDialogState = {
  fieldKey: string;
  fieldId: number;
} | null;

type SelectDialogState = {
  fieldKey: string;
  fieldId: number;
  options: { value: string; label: string }[];
} | null;
export default function ApplicationFormScreen() {
  const { token } = useApplicantAuth();
  const colors = useAppColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ id?: string }>();

  const id = Number(params.id);

  const { data: form, isLoading, error } = useQuery({
    queryKey: queryKeys.applicant.form(id),
    queryFn: () => applicantService.getForm(token!, id),
    enabled: Boolean(token) && Number.isFinite(id),
  });

  const [answers, setAnswers] = React.useState<Record<string, FieldAnswer>>({});
  const [fileDialog, setFileDialog] = React.useState<FileDialogState>(null);
  const [selectDialog, setSelectDialog] = React.useState<SelectDialogState>(null);
  const [uploadedFileName, setUploadedFileName] = React.useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: () =>
      applicantService.saveAnswers(token!, id, { answers }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.applicant.form(id) });
    },
  });

  const sections = form?.sections;
  const app = form?.application;

  const handleFileSelect = (fieldKey: string, fieldId: number) => {
    setFileDialog({ fieldKey, fieldId });
  };

  const handleFileUploaded = (fileName: string) => {
    if (fileDialog) {
      setAnswers((prev) => ({ ...prev, [fileDialog.fieldKey]: fileName }));
      setUploadedFileName(fileName);
      setFileDialog(null);
    }
  };

  const handleSelectOption = (fieldKey: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [fieldKey]: value }));
    if (selectDialog) {
      setSelectDialog(null);
    }
  };

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="body">Loading form…</AppText>
      </ScrollView>
    );
  }

  if (error || !sections) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.center}>
        <AppText variant="error">Form not available.</AppText>
        <AppButton
          title="Back"
          onPress={() => (router.push as (path: string) => void)(`/apply/applications/${id}`)}
          style={styles.backButton}
        />
      </ScrollView>
    );
  }

  const handleFieldChange = (fieldKey: string, value: FieldAnswer) => {
    setAnswers((prev) => ({ ...prev, [fieldKey]: value }));
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <AppText variant="h2" style={styles.headerTitle}>
            Application Form
          </AppText>
          <AppText variant="subtitle" style={styles.headerSubtitle}>
            {app?.application_number || "Application"}
          </AppText>
        </View>
        <Pressable style={styles.backPressable} onPress={() => (router as any).pop()}>
          <AppText variant="tiny" style={styles.backText}>
            Back
          </AppText>
        </Pressable>
      </View>

      {sections.map((sec) => (
        <View key={sec.id} style={styles.sectionContainer}>
          <AppText variant="bodyBold" style={styles.sectionTitle}>
            {sec.title}
          </AppText>
          {sec.description && (
            <AppText variant="muted" style={styles.sectionDescription}>
              {sec.description}
            </AppText>
          )}
          {sec.required && (
            <AppText variant="tiny" style={styles.requiredNote}>
              Required section
            </AppText>
          )}

          {sec.fields.map((field: { id: number; field_key: string; label: string; field_type: string; is_required: boolean; options?: { value: string; label: string }[]; placeholder?: string }) => {
            const currentValue = answers[field.field_key];
            const isFileUploaded = field.field_type === "file" && uploadedFileName !== null && currentValue === uploadedFileName;
            return (
              <View key={field.id} style={styles.fieldContainer}>
                <View style={styles.fieldRow}>
                  <AppText variant="label" style={styles.fieldLabel}>
                    {field.label}
                  </AppText>
                  {field.is_required && <AppText variant="tiny" style={styles.requiredMarker}>*</AppText>}
                </View>
                {field.field_type === "file" ? (
                  <Pressable
                    style={[styles.fileButton, isFileUploaded && styles.fileButtonActive]}
                    onPress={() => handleFileSelect(field.field_key, field.id)}
                  >
                    <IconSymbol name="plus-circle" size={18} color={colors.primary} />
                    <AppText variant="small" style={styles.fileButtonText}>
                      {isFileUploaded ? uploadedFileName : "Upload document"}
                    </AppText>
                  </Pressable>
                ) : field.field_type === "boolean" ? (
                  <Pressable
                    style={[
                      styles.toggleContainer,
                      currentValue === true ? styles.toggleActive : null,
                    ]}
                    onPress={() =>
                      handleFieldChange(field.field_key, !(currentValue === true))
                    }
                  >
                    <AppText variant="small" style={styles.toggleText}>
                      {currentValue === true ? "Accepted" : "Accept"}
                    </AppText>
                  </Pressable>
                ) : field.options?.length ? (
                  <Pressable style={styles.selectContainer} onPress={() => setSelectDialog({ fieldKey: field.field_key, fieldId: field.id, options: field.options! })}>
                    <AppText variant="body" style={styles.selectValue}>
                      {String(currentValue ?? "Select an option")}
                    </AppText>
                    <IconSymbol name="chevron-down" size={16} color={colors.textMuted} />
                  </Pressable>
                ) : (
                  <AppInput
                    value={String(currentValue ?? "")}
                    onChangeText={(v) =>
                      handleFieldChange(
                        field.field_key,
                        field.field_type === "number" ? Number(v) || null : v,
                      )
                    }
                    keyboardType={
                      field.field_type === "email" ? "email-address" : undefined
                    }
                    autoCapitalize={
                      field.field_type === "email" ? "none" : "sentences"
                    }
                    placeholder={field.placeholder ?? "Enter value"}
                  />
                )}
              </View>
            );
          })}
        </View>
      ))}

      <View style={styles.saveContainer}>
        <AppButton
          title="Save Answers"
          loading={saveMutation.isPending}
          onPress={() => saveMutation.mutate()}
          style={styles.saveButton}
        />
      </View>

      {fileDialog && (
        <AppDialogHost visible title="Upload Document" onClose={() => setFileDialog(null)}>
          <View style={styles.dialogBody}>
            <AppText variant="body">
              Select a file to upload for {fileDialog.fieldKey}.
            </AppText>
            <Pressable
              style={styles.dialogButton}
              onPress={() => handleFileUploaded("document.pdf")}
            >
              <AppText variant="bodyBold">Choose file (mock)</AppText>
            </Pressable>
            <Pressable style={[styles.dialogButton, styles.dialogCancel]} onPress={() => setFileDialog(null)}>
              <AppText variant="body">Cancel</AppText>
            </Pressable>
          </View>
        </AppDialogHost>
      )}

      {selectDialog && (
        <AppDialogHost visible title="Select Option" onClose={() => setSelectDialog(null)}>
          <View style={styles.dialogBody}>
            {selectDialog.options.map((opt) => (
              <Pressable
                key={opt.value}
                style={styles.dialogOption}
                onPress={() => handleSelectOption(selectDialog!.fieldKey, opt.value)}
              >
                <AppText variant="body">{opt.label}</AppText>
              </Pressable>
            ))}
            <Pressable style={[styles.dialogButton, styles.dialogCancel]} onPress={() => setSelectDialog(null)}>
              <AppText variant="body">Cancel</AppText>
            </Pressable>
          </View>
        </AppDialogHost>
      )}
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
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 0,
  },
  backPressable: {
    padding: 8,
  },
  backText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666666",
  },
  sectionContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 13,
    color: "#666666",
    marginBottom: 8,
  },
  requiredNote: {
    fontSize: 11,
    fontWeight: "600",
    color: "#e53935",
    textTransform: "uppercase",
    marginBottom: 12,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  fieldRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#333333",
  },
  requiredMarker: {
    color: "#e53935",
  },
  fileButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fileButtonActive: {
    borderColor: "#2196f3",
    backgroundColor: "#eef7ff",
  },
  fileButtonText: {
    fontSize: 13,
    color: "#666666",
  },
  toggleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  toggleActive: {
    backgroundColor: "#e3f2fd",
    borderColor: "#2196f3",
  },
  toggleText: {
    fontSize: 13,
    color: "#1a1a1a",
  },
  selectContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectValue: {
    fontSize: 13,
    color: "#1a1a1a",
  },
  saveContainer: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  saveButton: {
    marginTop: 8,
  },
  backButton: {
    marginTop: 16,
  },
  dialogBody: {
    padding: 16,
    gap: 12,
  },
  dialogButton: {
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  dialogCancel: {
    marginTop: 8,
  },
  dialogOption: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
});
