
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSubjectRegistrationsScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Subject Registration",
        subtitle: "Student subject registrations and adjustments",
        icon: "clipboard-list",
        resourceKey: "subject-registrations",
        fields: [
          { key: "student_id", label: "Student ID", type: "text", placeholder: "Optional" },
          { key: "subject_id", label: "Subject ID", type: "text", placeholder: "Optional" },
          { key: "session_id", label: "Session ID", type: "text", placeholder: "Optional" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
            { label: "Dropped", value: "dropped" },
            { label: "Completed", value: "completed" },
          ]},
        ],
        emptyItem: () => ({ student_id: "", subject_id: "", session_id: "", status: "active" }),
        list: () => academicApi.listSubjectRegistrations(),
        create: (input) => academicApi.createSubjectRegistration({
          student_id: input.student_id !== "" && input.student_id !== null && input.student_id !== undefined ? Number(input.student_id) : null,
          subject_id: input.subject_id !== "" && input.subject_id !== null && input.subject_id !== undefined ? Number(input.subject_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive" | "dropped" | "completed",
        }),
        update: (id, input) => academicApi.updateSubjectRegistration(id, {
          student_id: input.student_id !== "" && input.student_id !== null && input.student_id !== undefined ? Number(input.student_id) : null,
          subject_id: input.subject_id !== "" && input.subject_id !== null && input.subject_id !== undefined ? Number(input.subject_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive" | "dropped" | "completed",
        }),
        remove: (id) => academicApi.deleteSubjectRegistration(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              Registration #{String(item.id ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Student: ${String(item.student_id ?? "")} · Subject: ${String(item.subject_id ?? "")} · Session: ${String(item.session_id ?? "")}`,
          meta: (item) => null,
        },
      }}
    />
  );
}
