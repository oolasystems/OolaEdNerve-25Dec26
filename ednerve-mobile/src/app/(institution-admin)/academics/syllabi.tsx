
import React from "react";
import { AppText } from "@/components/ui/app-text";
import { useAppColors } from "@/hooks/use-app-colors";
import AcademicResourceScreen from "@/modules/academic/components/academic-resource-screen";
import { academicApi } from "@/modules/academic/services/academic-service";

export default function AcademicSyllabiScreen() {
  const colors = useAppColors();

  return (
    <AcademicResourceScreen
      config={{
        title: "Curriculum & Syllabus",
        subtitle: "Curriculum structures and semester subject mappings",
        icon: "file-text",
        resourceKey: "syllabi",
        fields: [
          { key: "programme_id", label: "Programme ID", type: "text", placeholder: "Optional" },
          { key: "session_id", label: "Session ID", type: "text", placeholder: "Optional" },
          { key: "title", label: "Title", type: "text", placeholder: "Syllabus - Year 1" },
          { key: "status", label: "Status", type: "select", options: [
            { label: "Draft", value: "draft" },
            { label: "Submitted", value: "submitted" },
            { label: "Approved", value: "approved" },
            { label: "Published", value: "published" },
            { label: "Archived", value: "archived" },
          ]},
        ],
        emptyItem: () => ({ programme_id: "", session_id: "", title: "", status: "draft" }),
        list: () => academicApi.listSyllabi(),
        create: (input) => academicApi.createSyllabus({
          programme_id: input.programme_id !== "" && input.programme_id !== null && input.programme_id !== undefined ? Number(input.programme_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          title: String(input.title ?? ""),
          status: String(input.status ?? "draft") as "draft" | "submitted" | "approved" | "published" | "archived",
        }),
        update: (id, input) => academicApi.updateSyllabus(id, {
          programme_id: input.programme_id !== "" && input.programme_id !== null && input.programme_id !== undefined ? Number(input.programme_id) : null,
          session_id: input.session_id !== "" && input.session_id !== null && input.session_id !== undefined ? Number(input.session_id) : null,
          title: String(input.title ?? ""),
          status: String(input.status ?? "draft") as "draft" | "submitted" | "approved" | "published" | "archived",
        }),
        remove: (id) => academicApi.deleteSyllabus(id),
        statusField: "status",
        itemRender: {
          label: (item) => (
            <AppText variant="bodyBold" style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>
              {String(item.title ?? "")}
            </AppText>
          ),
          subtitle: (item) => `Programme ID: ${String(item.programme_id ?? "")} · Session ID: ${String(item.session_id ?? "")}`,
          meta: (item) => null,
        },
      }}
    />
  );
}
