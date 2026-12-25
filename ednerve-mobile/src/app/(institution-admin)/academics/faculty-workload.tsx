
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function FacultyWorkloadScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Teaching & Workload",
        subtitle: "Faculty assignments and teaching responsibilities",
        icon: "briefcase",
        resourceKey: "faculty-workload",
        fields: [
          { key: "faculty_id", label: "Faculty ID", type: "text", placeholder: "Optional" },
          { key: "subject_id", label: "Subject ID", type: "text", placeholder: "Optional" },
          { key: "session_id", label: "Session ID", type: "text", placeholder: "Optional" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ]},
        ],
        emptyItem: () => ({ faculty_id: "", subject_id: "", session_id: "", status: "active" }),
        list: () => academicApi.listFacultyWorkload(),
        create: (input) => academicApi.createFacultyWorkload({
          faculty_id: input.faculty_id !== "" && input.faculty_id !== null && input.faculty_id !== undefined ? Number(input.faculty_id) : null,
          subject_id: input.subject_id !== "" && input.subject_id !== null && input.subject_id !== undefined ? Number(input.subject_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        update: (id, input) => academicApi.updateFacultyWorkload(id, {
          faculty_id: input.faculty_id !== "" && input.faculty_id !== null && input.faculty_id !== undefined ? Number(input.faculty_id) : null,
          subject_id: input.subject_id !== "" && input.subject_id !== null && input.subject_id !== undefined ? Number(input.subject_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          status: String(input.status ?? "active") as "active" | "inactive",
        }),
        remove: (id) => academicApi.deleteFacultyWorkload(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              Workload #{String(item.id ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Faculty: ${String(item.faculty_id ?? "")} · Subject: ${String(item.subject_id ?? "")} · Session: ${String(item.session_id ?? "")}`,
          meta: (item) => null,
        },
      }}
    />
  );
}
